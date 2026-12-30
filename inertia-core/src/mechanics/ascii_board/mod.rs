use std::fmt;
use std::str::FromStr;

use itertools::Itertools;

use crate::mechanics::Position;
use crate::mechanics::Square;
use drawing::Drawing;

mod drawing;
mod placement;

mod error;
pub use error::*;

const BOARD_SIZE: usize = 16;

/// Displays and parses a position as an ASCII drawing.
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub struct AsciiBoard(pub Position);

impl FromStr for AsciiBoard {
  type Err = AsciiBoardError;

  fn from_str(input: &str) -> Result<Self, Self::Err> {
    let drawing = Drawing::parse(input)?;
    Ok(Self(Position::try_from(drawing)?))
  }
}

impl fmt::Display for AsciiBoard {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    let labels = (0..BOARD_SIZE).map(|col| format!("{col:x}")).join("   ");
    write!(f, "    {labels}")?;
    for row in 0..BOARD_SIZE {
      write!(f, "\n{}\n{}", self.wall_line(row), self.square_line(row))?;
    }
    write!(f, "\n{}", self.wall_line(BOARD_SIZE))?;
    for (actor, &square) in self.0.actor_squares.0.iter().enumerate() {
      if self.drawn_actor(square) != Some(actor) {
        let field = Marker::Actor(actor as u8);
        write!(f, "\n{field}: {:02x}", square.0)?;
      }
    }
    Ok(())
  }
}

impl AsciiBoard {
  fn wall_line(&self, line: usize) -> String {
    let segments = (0..BOARD_SIZE)
      .map(|col| {
        let is_wall = is_border(line) || self.0.walled_board.col(col)[line - 1];
        if is_wall { "---" } else { "   " }
      })
      .join("+");
    format!("  +{segments}+")
  }

  fn square_line(&self, row: usize) -> String {
    let squares = (0..BOARD_SIZE)
      .map(|col| {
        let is_wall = is_border(col) || self.0.walled_board.row(row)[col - 1];
        let wall = if is_wall { '|' } else { ' ' };
        format!("{wall}{}", self.square(Square::from_row_col(row, col)))
      })
      .join("");
    format!("{row:x} {squares}|")
  }

  fn square(&self, square: Square) -> String {
    let actor = self
      .drawn_actor(square)
      .map_or(" ".to_owned(), |actor| actor.to_string());
    if self.0.goal == square {
      format!("[{actor}]")
    } else {
      format!(" {actor} ")
    }
  }

  /// The lowest actor on a square is drawn, and fields place the others.
  fn drawn_actor(&self, square: Square) -> Option<usize> {
    self
      .0
      .actor_squares
      .0
      .iter()
      .position(|&actor_square| actor_square == square)
  }
}

fn is_border(line: usize) -> bool {
  line == 0 || line == BOARD_SIZE
}

#[cfg(test)]
mod test {
  use super::*;
  use crate::board_generators::ClassicBoardGenerator;
  use crate::mechanics::ActorSquares;
  use crate::mechanics::B64EncodedCompressedPosition;
  use crate::mechanics::CompressedPosition;
  use crate::mechanics::PositionGenerator;
  use crate::mechanics::WalledBoard;
  use indoc::indoc;
  use pretty_assertions::assert_eq;
  use rstest::rstest;

  const FULL_BOARD: &str = indoc! {"
        0   1   2   3   4   5   6   7   8   9   a   b   c   d   e   f
      +---+---+---+---+---+---+---+---+---+---+---+---+---+---+---+---+
    0 | 0             |                               |               |
      +   +   +   +   +---+   +   +   +   +   +   +   +   +   +   +   +
    1 |                   |                       |                   |
      +   +   +   +   +   +   +   +   +   +   +---+   +   +   +   +   +
    2 |                                        [3]        |           |
      +   +   +   +   +   +   +   +   +   +   +   +   +   +---+   +   +
    3 |       |                                                       |
      +   +---+   +   +   +   +   +   +   +   +---+   +   +   +   +   +
    4 |                                       |                       |
      +   +   +   +   +   +   +   +   +   +   +   +   +   +   +   +---+
    5 |                           |                                   |
      +---+   +   +---+   +   +---+   +   +   +   +   +   +   +   +   +
    6 |           | 1                                             |   |
      +   +   +   +   +   +   +   +---+---+   +   +   +   +   +---+   +
    7 |                           |       |                           |
      +   +   +   +   +   +   +   +   +   +   +   +   +   +   +   +   +
    8 |                           |       |                           |
      +   +   +   +   +   +   +   +---+---+   +   +   +   +   +   +   +
    9 |   |                                                           |
      +   +---+   +   +---+   +   +   +   +   +   +   +---+   +   +   +
    a |                   |                               |           |
      +   +   +   +   +   +   +---+   +   +   +   +   +   +   +   +   +
    b |                       |                                       |
      +---+   +   +   +   +   +   +   +   +   +   +   +   +   +   +   +
    c |                                       |                       |
      +   +   +---+   +   +   +   +   +   +---+   +   +   +   +   +---+
    d |           |                                           |       |
      +   +   +   +   +   +   +   +   +   +   +   +   +   +   +---+   +
    e |                   |                                           |
      +   +   +   +   +   +---+   +   +   +   +   +   +   +   +   +   +
    f |                   |                       |                 2 |
      +---+---+---+---+---+---+---+---+---+---+---+---+---+---+---+---+
  "};

  /// Walls are given as the squares to the left of and above each wall.
  fn position(
    walls_right: &[u8],
    walls_down: &[u8],
    actors: [u8; 4],
    goal: u8,
  ) -> Position {
    let mut walled_board = WalledBoard::EMPTY;
    for &square in walls_right {
      walled_board.set_wall_right(square, true);
    }
    for &square in walls_down {
      walled_board.set_wall_down(square, true);
    }
    Position {
      walled_board,
      actor_squares: ActorSquares::from_bytes(actors),
      goal: Square(goal),
    }
  }

  fn full_board_position() -> Position {
    position(
      &[
        0x03, 0x0b, 0x14, 0x1a, 0x2c, 0x31, 0x49, 0x56, 0x62, 0x6e, 0x76, 0x78,
        0x86, 0x88, 0x90, 0xa4, 0xac, 0xb5, 0xc9, 0xd2, 0xdd, 0xe4, 0xf4, 0xfa,
      ],
      &[
        0x04, 0x1a, 0x2d, 0x31, 0x3a, 0x4f, 0x50, 0x53, 0x56, 0x67, 0x68, 0x6e,
        0x87, 0x88, 0x91, 0x94, 0x9c, 0xa6, 0xb0, 0xc2, 0xc9, 0xcf, 0xde, 0xe5,
      ],
      [0x00, 0x63, 0xff, 0x2a],
      0x2a,
    )
  }

  fn parse(drawing: &str) -> Result<Position, String> {
    drawing
      .parse::<AsciiBoard>()
      .map(|board| board.0)
      .map_err(|error| error.to_string())
  }

  #[test]
  fn display_full_board() {
    assert_eq!(
      AsciiBoard(full_board_position()).to_string(),
      FULL_BOARD.trim_end()
    );
  }

  #[test]
  fn display_places_undrawable_actors_with_fields() {
    let board = AsciiBoard(position(&[], &[], [0x00, 0x2a, 0x00, 0x2a], 0x00));
    let grid_line_count = FULL_BOARD.lines().count();
    assert_eq!(
      board
        .to_string()
        .lines()
        .skip(grid_line_count)
        .collect_vec(),
      ["actor-2: 00", "actor-3: 2a"],
    );
  }

  #[rstest]
  #[case::full(FULL_BOARD, full_board_position())]
  #[case::corner(
    indoc! {"
          0   1   2   3
        +---+---+---+---+
      0 | 0     |
        +   +   +   +---+
      1 |           |
        +---+   +   +   +
      2 |     1
        +   +   +   +   +
      3 |        [ ]
        +   +   +   +   +
      actor-2: 88
      actor-3: 99
    "},
    position(&[0x01, 0x12], &[0x03, 0x10], [0x00, 0x21, 0x88, 0x99], 0x32),
  )]
  #[case::interior(
    indoc! {"
          6   7   8   9
        +   +   +   +   +
      6               0
        +   +---+---+   +
      7     |       |
        +   +   +   +   +
      8     |       |
        +   +---+---+   +
      9          [ ]
        +   +   +   +   +
      actor-1: 63
      actor-2: ff
      actor-3: 2a
    "},
    position(
      &[0x76, 0x78, 0x86, 0x88],
      &[0x67, 0x68, 0x87, 0x88],
      [0x69, 0x63, 0xff, 0x2a],
      0x98,
    ),
  )]
  #[case::closed_interior_box(
    indoc! {"
          7
        +---+
      7 |[0]|
        +---+
      actor-1: 01
      actor-2: 02
      actor-3: 03
    "},
    position(&[0x76, 0x77], &[0x67, 0x77], [0x77, 0x01, 0x02, 0x03], 0x77),
  )]
  #[case::bottom_right_corner_with_uppercase_labels(
    indoc! {"
          E   F
        +   +---+
      E   0   1 |
        +   +   +
      F | 2  [3]|
        +---+---+
    "},
    position(&[0xfd], &[0xdf], [0xee, 0xef, 0xfe, 0xff], 0xff),
  )]
  #[case::shared_squares(
    "    0\n  +---+\n0 |[1]\n  +   +\nactor-0: 00\nactor-2: 22\nactor-3: 22",
    position(&[], &[], [0x00, 0x00, 0x22, 0x22], 0x00),
  )]
  #[case::fields_in_any_order_with_spaces(
    "    0\n  +---+\n0 |\n  +   +\n\n  goal :  4A  \nactor-3:33\n\nactor-0: 30\nactor-2: 32\nactor-1: 31\n",
    position(&[], &[], [0x30, 0x31, 0x32, 0x33], 0x4a),
  )]
  #[case::blank_lines_and_carriage_returns(
    "\r\n  \r\n    0   1\r\n  +---+---+\r\n0 | 0   1\r\n  +   +   +\r\n1 | 2  [3]\r\n  +   +   +\r\n\r\n",
    position(&[], &[], [0x00, 0x01, 0x10, 0x11], 0x11),
  )]
  fn parses(#[case] drawing: &str, #[case] expected: Position) {
    assert_eq!(parse(drawing), Ok(expected));
  }

  #[rstest]
  #[case::empty("\n  \n", "line 1, column 1: no drawing")]
  #[case::only_fields("goal: 00", "line 1, column 1: no drawing")]
  #[case::tab(
    "    0\n  +---+\n0 |\t0\n  +   +",
    "line 3, column 4: expected '[' or ' ', found '\\t'"
  )]
  #[case::non_ascii(
    "    0\n  +---+\n0 │ 0\n  +   +",
    "line 3, column 3: expected '|' or ' ', found '│'"
  )]
  #[case::indented(
    "      0\n    +---+\n  0 |\n    +   +",
    "line 1, column 5: expected a hex digit, found ' '"
  )]
  #[case::grid_point(
    "    0   1\n  +---+---+\n0 |\n  +   -   +",
    "line 4, column 7: expected '+', found '-'"
  )]
  #[case::partial_wall_segment(
    "    0\n  +---+\n0 |\n  +-- +",
    "line 4, column 6: expected '-', found ' '"
  )]
  #[case::vertical_wall(
    "    0   1\n  +---+---+\n0 |   +\n  +   +   +",
    "line 3, column 7: expected '|' or ' ', found '+'"
  )]
  #[case::open_top_border(
    "    0   1\n  +---+   +\n0 |\n  +   +   +",
    "line 2, column 8: the border of the board must be drawn as a wall"
  )]
  #[case::open_right_border(
    "    f\n  +---+\n0\n  +   +",
    "line 3, column 7: the border of the board must be drawn as a wall"
  )]
  #[case::bad_actor(
    "    0\n  +---+\n0 | 4\n  +   +",
    "line 3, column 5: expected an actor from 0 to 3 or ' ', found '4'"
  )]
  #[case::unclosed_goal(
    "    0\n  +---+\n0 |[0\n  +   +",
    "line 3, column 6: expected ']', found the end of the line"
  )]
  #[case::unopened_goal(
    "    0\n  +---+\n0 | 0]\n  +   +",
    "line 3, column 6: expected ' ', found ']'"
  )]
  #[case::column_label_not_hex(
    "    g\n  +---+\n0 |\n  +   +",
    "line 1, column 5: expected a hex digit, found 'g'"
  )]
  #[case::column_labels_not_contiguous(
    "    4   6\n  +---+---+\n0\n  +   +   +",
    "line 1, column 9: expected label '5'"
  )]
  #[case::column_labels_off_the_board(
    "    f   0\n  +---+---+\n0\n  +   +   +",
    "line 1, column 9: the grid extends past the edge of the board"
  )]
  #[case::unlabeled(
    "+---+\n| 0\n+   +",
    "line 1, column 1: expected ' ', found '+'"
  )]
  #[case::row_labels_not_contiguous(
    "    4\n  +   +\n4\n  +   +\n6\n  +   +",
    "line 5, column 1: expected label '5'"
  )]
  #[case::missing_row_labels(
    "    0\n  +---+\n  |\n  +   +",
    "line 3, column 1: expected a hex digit, found ' '"
  )]
  #[case::rows_off_the_board(
    "    4\n  +   +\nf\n  +---+\n0\n  +   +",
    "line 5, column 1: the grid extends past the edge of the board"
  )]
  #[case::long_line(
    "    0\n  +---+\n0 |    0\n  +   +",
    "line 3, column 8: expected the end of the line, found '0'"
  )]
  #[case::no_square_lines(
    "    0\n  +---+",
    "line 3, column 3: expected '|' or ' ', found the end of the grid"
  )]
  #[case::missing_last_wall_line(
    "    0\n  +---+\n0 |",
    "line 4, column 3: expected '+', found the end of the grid"
  )]
  #[case::drawn_twice(
    "    0   1\n  +---+---+\n0 | 0   0\n  +   +   +",
    "line 3, column 9: actor-0 is placed more than once"
  )]
  #[case::field_twice(
    "    0\n  +---+\n0 |\n  +   +\ngoal: 22\ngoal: 33",
    "line 6, column 1: goal is placed more than once"
  )]
  #[case::drawn_and_field(
    "    0\n  +---+\n0 | 0\n  +   +\nactor-0: 22",
    "line 5, column 1: actor-0 is placed more than once"
  )]
  #[case::syntax_error_after_open_border(
    "    0\n  +   +\n0 |\n  +   +\ngoal 12",
    "line 5, column 6: expected ':', found '1'"
  )]
  #[case::unknown_field(
    "    0\n  +---+\n0 |\n  +   +\n  e: 12",
    "line 5, column 3: unknown field 'e'"
  )]
  #[case::field_without_colon(
    "    0\n  +---+\n0 |\n  +   +\ngoal 12",
    "line 5, column 6: expected ':', found '1'"
  )]
  #[case::grid_after_fields(
    "    0\n  +---+\n0 |\n  +   +\ngoal: 12\n+---+",
    "line 6, column 1: expected a field name, found '+'"
  )]
  #[case::bad_square(
    "    0\n  +---+\n0 |\n  +   +\ngoal: 123",
    "line 5, column 7: expected a square as two hex digits"
  )]
  #[case::missing_square(
    "    0\n  +---+\n0 |\n  +   +\ngoal:",
    "line 5, column 6: expected a square as two hex digits"
  )]
  #[case::field_inside_grid(
    "    0\n  +---+\n0 |\n  +   +\ngoal: 00",
    "line 5, column 7: goal must be drawn, because its square is inside the grid"
  )]
  #[case::actor_field_on_drawn_goal(
    "    0\n  +---+\n0 |[ ]\n  +   +\nactor-0: 00",
    "line 5, column 10: actor-0 must be drawn, because its square is inside the grid"
  )]
  #[case::goal_field_on_drawn_actor(
    "    0\n  +---+\n0 | 0\n  +   +\ngoal: 00",
    "line 5, column 7: goal must be drawn, because its square is inside the grid"
  )]
  #[case::missing_actor(
    "    0\n  +---+\n0 |[0]\n  +   +\nactor-2: 22",
    "line 1, column 1: actor-1 is neither drawn nor given as a field"
  )]
  #[case::missing_goal(
    "    0   1\n  +---+---+\n0 | 0   1\n  +   +   +\n1 | 2   3\n  +   +   +",
    "line 1, column 1: goal is neither drawn nor given as a field"
  )]
  fn rejects(#[case] drawing: &str, #[case] expected: &str) {
    assert_eq!(parse(drawing), Err(expected.to_owned()));
  }

  #[test]
  fn round_trips() {
    let samples =
      inertia_fixtures::SAMPLE_POSITIONS
        .iter()
        .map(|&(_, base64, _)| {
          let base64 = B64EncodedCompressedPosition(base64.to_owned());
          let compressed = CompressedPosition::try_from(base64).unwrap();
          Position::try_from(compressed).unwrap()
        });
    let generated = std::iter::repeat_with(|| {
      ClassicBoardGenerator::new().generate_position()
    });
    let positions = samples
      .chain(generated.take(100))
      .flat_map(|position| {
        let actor_squares = ActorSquares([position.goal; 4]);
        let stacked = Position {
          actor_squares,
          ..position
        };
        [position, stacked]
      })
      .collect_vec();

    let parsed = positions
      .iter()
      .map(|&position| parse(&AsciiBoard(position).to_string()).unwrap())
      .collect_vec();
    assert_eq!(parsed, positions);
  }
}
