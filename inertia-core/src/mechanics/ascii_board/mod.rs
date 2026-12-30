use std::fmt;
use std::str::FromStr;

use itertools::Itertools;

use crate::mechanics::Position;
use crate::mechanics::Square;
use grid::DrawnSquare;
use grid::Grid;
use placement::read_markers;
use text::Text;

mod grid;
mod placement;
mod text;

mod error;
pub use error::*;

mod marker;
pub use marker::*;

/// Displays and parses a position as an ASCII drawing.
#[derive(Copy, Clone, PartialEq, Eq)]
pub struct AsciiBoard(pub Position);

impl FromStr for AsciiBoard {
  type Err = AsciiBoardError;

  fn from_str(input: &str) -> Result<Self, Self::Err> {
    let text = Text::parse(input)?;
    let grid = Grid::locate(&text)?;
    let walled_board = grid.read_walls(&text)?;
    let (actor_squares, goal) = read_markers(&grid, &text)?;
    Ok(Self(Position {
      walled_board,
      actor_squares,
      goal,
    }))
  }
}

impl fmt::Display for AsciiBoard {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    let Self(position) = self;
    let actors = || (0..).zip(position.actor_squares.0);
    // The lowest actor on a square is drawn, and fields place the others.
    let drawn_actor = |square| {
      actors()
        .find(|&(_, actor_square)| actor_square == square)
        .map(|(actor, _)| actor)
    };
    let grid = Grid::FULL.draw(&position.walled_board, |square| DrawnSquare {
      actor: drawn_actor(square),
      is_goal: position.goal == square,
    });
    let fields = actors()
      .filter(|&(actor, square)| drawn_actor(square) != Some(actor))
      .map(|(actor, Square(square))| {
        format!("{}: {square:02x}", Marker::Actor(actor))
      });
    f.write_str(&grid.into_iter().chain(fields).join("\n"))
  }
}

/// Starts on a new line, so that a failed assertion shows an aligned drawing.
impl fmt::Debug for AsciiBoard {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    write!(f, "\n{self}")
  }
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

  /// Walls are to the right of and below the given squares.
  fn board(
    walls_right: &[u8],
    walls_down: &[u8],
    actors: [u8; 4],
    goal: u8,
  ) -> AsciiBoard {
    let mut walled_board = WalledBoard::EMPTY;
    for &square in walls_right {
      walled_board.set_wall_right(square, true);
    }
    for &square in walls_down {
      walled_board.set_wall_down(square, true);
    }
    AsciiBoard(Position {
      walled_board,
      actor_squares: ActorSquares::from_bytes(actors),
      goal: Square(goal),
    })
  }

  fn full_board() -> AsciiBoard {
    board(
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

  #[test]
  fn display_full_board() {
    assert_eq!(full_board().to_string(), FULL_BOARD.trim_end());
  }

  #[test]
  fn display_writes_fields_for_actors_that_share_a_square() {
    let board = board(&[], &[], [0x00, 0x2a, 0x00, 0x2a], 0x00);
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
  #[case::full(FULL_BOARD, full_board())]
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
    board(&[0x01, 0x12], &[0x03, 0x10], [0x00, 0x21, 0x88, 0x99], 0x32),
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
    board(&[0x76, 0x78, 0x86, 0x88], &[0x67, 0x68, 0x87, 0x88], [0x69, 0x63, 0xff, 0x2a], 0x98),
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
    board(&[0x76, 0x77], &[0x67, 0x77], [0x77, 0x01, 0x02, 0x03], 0x77),
  )]
  #[case::last_corner_with_uppercase_labels(
    indoc! {"
          E   F
        +   +---+
      E   0   1 |
        +   +   +
      F | 2  [3]|
        +---+---+
    "},
    board(&[0xfd], &[0xdf], [0xee, 0xef, 0xfe, 0xff], 0xff),
  )]
  #[case::shared_squares(
    indoc! {"
          0
        +---+
      0 |[1]
        +   +
      actor-0: 00
      actor-2: 22
      actor-3: 22
    "},
    board(&[], &[], [0x00, 0x00, 0x22, 0x22], 0x00),
  )]
  #[case::fields_in_any_order_with_spaces(
    "    0\n  +---+\n0 |\n  +   +\n\n  goal :  4A  \nactor-3:33\n\nactor-0: 30\nactor-2: 32\nactor-1: 31\n",
    board(&[], &[], [0x30, 0x31, 0x32, 0x33], 0x4a),
  )]
  #[case::blank_lines_and_carriage_returns_and_trailing_spaces(
    "\r\n  \r\n    0   1  \r\n  +---+---+  \r\n0 | 0   1\r\n  +   +   +\r\n1 | 2  [3]\r\n  +   +   +\r\n\r\n",
    board(&[], &[], [0x00, 0x01, 0x10, 0x11], 0x11),
  )]
  fn parses(#[case] drawing: &str, #[case] expected: AsciiBoard) {
    assert_eq!(drawing.parse(), Ok(expected));
  }

  #[rstest]
  #[case::empty("\n  \n", "no grid")]
  #[case::only_fields("goal: 00", "no grid")]
  #[case::tab(
    "    0\n  +---+\n0 |\t0\n  +   +",
    "line 3, column 4: expected ' ', found '\\t'"
  )]
  #[case::non_ascii(
    "    0\n  +---+\n0 \u{2502} 0\n  +   +",
    "line 3, column 3: expected '|', found '\u{2502}'"
  )]
  #[case::extra_indentation(
    "      0\n    +---+\n  0 |\n    +   +",
    "line 1, column 5: expected a label from 0 to f, found ' '"
  )]
  #[case::no_labels(
    indoc! {"
      +---+
      | 0
      +   +
    "},
    "line 1, column 5: expected a label from 0 to f, found '+'",
  )]
  #[case::title(
    indoc! {"
      My board
          0
        +---+
      0 |
        +   +
    "},
    "line 1, column 5: expected a label from 0 to f, found 'o'",
  )]
  #[case::missing_row_label(
    "    0\n  +---+\n  |\n  +   +",
    "line 3, column 1: expected a label from 0 to f, found ' '"
  )]
  #[case::col_labels_out_of_order(
    indoc! {"
          4   6
        +---+---+
      0 |
        +   +   +
    "},
    "line 1, column 9: expected '5', found '6'",
  )]
  #[case::row_labels_out_of_order(
    indoc! {"
          4
        +   +
      4
        +   +
      6
        +   +
    "},
    "line 5, column 1: expected '5', found '6'",
  )]
  #[case::cols_off_the_board(
    indoc! {"
          f   0
        +---+---+
      0
        +   +   +
    "},
    "line 1, column 9: the grid extends past the edge of the board",
  )]
  #[case::rows_off_the_board(
    indoc! {"
          4
        +   +
      f
        +---+
      0
        +   +
    "},
    "line 5, column 1: the grid extends past the edge of the board",
  )]
  #[case::bad_grid_point(
    indoc! {"
          0   1
        +---+---+
      0 |
        +   -   +
    "},
    "line 4, column 7: expected '+', found '-'",
  )]
  #[case::bad_wall_start(
    indoc! {"
          0
        +---+
      0 |
        + --+
    "},
    "line 4, column 4: expected '-', found ' '",
  )]
  #[case::bad_wall_middle(
    indoc! {"
          0
        +---+
      0 |
        +- -+
    "},
    "line 4, column 4: expected ' ', found '-'",
  )]
  #[case::bad_wall_end(
    indoc! {"
          0
        +---+
      0 |
        +-- +
    "},
    "line 4, column 6: expected '-', found ' '",
  )]
  #[case::bad_side_wall(
    indoc! {"
          0   1
        +---+---+
      0 |   +
        +   +   +
    "},
    "line 3, column 7: expected ' ', found '+'",
  )]
  #[case::open_top_border(
    indoc! {"
          0   1
        +---+   +
      0 |
        +   +   +
    "},
    "line 2, column 8: expected '-', found ' '",
  )]
  #[case::open_side_border(
    indoc! {"
          f
        +---+
      0
        +   +
    "},
    "line 3, column 7: expected '|', found ' '",
  )]
  #[case::bad_actor(
    indoc! {"
          0
        +---+
      0 | 4
        +   +
    "},
    "line 3, column 5: expected ' ', found '4'",
  )]
  #[case::unclosed_goal(
    indoc! {"
          0
        +---+
      0 |[0
        +   +
    "},
    "line 3, column 6: expected ']', found ' '",
  )]
  #[case::unopened_goal(
    indoc! {"
          0
        +---+
      0 | 0]
        +   +
    "},
    "line 3, column 6: expected ' ', found ']'",
  )]
  #[case::long_line(
    indoc! {"
          0
        +---+
      0 |    0
        +   +
    "},
    "line 3, column 8: expected the end of the line, found '0'",
  )]
  #[case::only_col_labels(
    "    0",
    "line 3, column 1: expected a label from 0 to f, found ' '"
  )]
  #[case::field_in_place_of_first_row(
    indoc! {"
          0
        +---+
      actor-0: 22
    "},
    "line 3, column 2: expected ' ', found 'c'",
  )]
  #[case::missing_last_wall_line(
    indoc! {"
          0
        +---+
      0 |
    "},
    "line 4, column 3: expected '+', found ' '",
  )]
  #[case::drawn_twice(
    indoc! {"
          0   1
        +---+---+
      0 | 0   0
        +   +   +
    "},
    "line 3, column 9: actor-0 is placed more than once",
  )]
  #[case::field_twice(
    indoc! {"
          0
        +---+
      0 |
        +   +
      goal: 22
      goal: 33
    "},
    "line 6, column 1: goal is placed more than once",
  )]
  #[case::drawn_and_field(
    indoc! {"
          0
        +---+
      0 | 0
        +   +
      actor-0: 22
    "},
    "line 5, column 1: actor-0 is placed more than once",
  )]
  #[case::unknown_field(
    indoc! {"
          0
        +---+
      0 |
        +   +
        gaol: 12
    "},
    "line 5, column 3: unknown field 'gaol', expected goal or actor-0 to actor-3",
  )]
  #[case::field_without_colon(
    indoc! {"
          0
        +---+
      0 |
        +   +
      goal: 12
      actor-0 13
    "},
    "line 6, column 1: expected a field such as 'goal: 2a'",
  )]
  #[case::bad_square(
    indoc! {"
          0
        +---+
      0 |
        +   +
      goal: 123
    "},
    "line 5, column 7: expected a square as two hex digits, such as 2a",
  )]
  #[case::missing_square(
    indoc! {"
          0
        +---+
      0 |
        +   +
      goal:
    "},
    "line 5, column 6: expected a square as two hex digits, such as 2a",
  )]
  #[case::goal_field_on_drawn_actor(
    indoc! {"
          0
        +---+
      0 | 0
        +   +
      goal: 00
    "},
    "line 5, column 7: goal must be drawn, because its square is inside the grid",
  )]
  #[case::actor_field_on_drawn_goal(
    indoc! {"
          0
        +---+
      0 |[ ]
        +   +
      actor-0: 00
    "},
    "line 5, column 10: actor-0 must be drawn, because its square is inside the grid",
  )]
  #[case::missing_actor(
    indoc! {"
          0
        +---+
      0 |[0]
        +   +
      actor-2: 22
    "},
    "actor-1 is neither drawn nor given as a field",
  )]
  #[case::missing_goal(
    indoc! {"
          0   1
        +---+---+
      0 | 0   1
        +   +   +
      1 | 2   3
        +   +   +
    "},
    "goal is neither drawn nor given as a field",
  )]
  fn rejects(#[case] drawing: &str, #[case] expected: &str) {
    let error = drawing.parse::<AsciiBoard>().unwrap_err();
    assert_eq!(error.to_string(), expected);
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
    let changed = samples
      .chain(generated.take(100))
      .flat_map(|position| {
        let stacked = Position {
          actor_squares: ActorSquares([position.goal; 4]),
          ..position
        };
        [AsciiBoard(position), AsciiBoard(stacked)]
      })
      .map(|board| (Ok(board), board.to_string().parse()))
      .find(|(board, parsed)| board != parsed);
    assert_eq!(changed, None);
  }
}
