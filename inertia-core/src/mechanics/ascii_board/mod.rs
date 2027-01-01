use std::fmt;
use std::str::FromStr;

use itertools::Itertools;

use crate::mechanics::Position;
use crate::mechanics::Square;
use drawing::Drawing;
use drawing::Located;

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
    Drawing::parse(input)
      .and_then(Position::try_from)
      .map(Self)
      .map_err(|Located { value, offset }| AsciiBoardError {
        location: Location::of_offset(input, offset),
        kind: value,
      })
  }
}

impl fmt::Display for AsciiBoard {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    let labels = (0..BOARD_SIZE).map(|col| format!("{col:x}")).join("   ");
    write!(f, "    {labels}")?;
    for row in 0..BOARD_SIZE {
      write!(
        f,
        "\n{}\n{}",
        self.format_edge_row(row),
        self.format_square_row(row)
      )?;
    }
    write!(f, "\n{}", self.format_edge_row(BOARD_SIZE))?;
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
  fn format_edge_row(&self, line: usize) -> String {
    let segments = (0..BOARD_SIZE)
      .map(|col| {
        let is_wall = is_border(line) || self.0.walled_board.col(col)[line - 1];
        if is_wall { "---" } else { "   " }
      })
      .join("+");
    format!("  +{segments}+")
  }

  fn format_square_row(&self, row: usize) -> String {
    let squares = (0..BOARD_SIZE)
      .map(|col| {
        let is_wall = is_border(col) || self.0.walled_board.row(row)[col - 1];
        let wall = if is_wall { '|' } else { ' ' };
        format!(
          "{wall}{}",
          self.format_square(Square::from_row_col(row, col))
        )
      })
      .join("");
    format!("{row:x} {squares}|")
  }

  fn format_square(&self, square: Square) -> String {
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
  use crate::mechanics::ActorSquares;
  use crate::mechanics::WalledBoard;
  use indoc::indoc;
  use pretty_assertions::assert_eq;
  use rstest::rstest;

  const VALID: &str = indoc! {"
        e   f
      +   +---+
    e   0     |
      +   +   +
    f | 1  [ ]|
      +---+---+
    actor-2: 00
    actor-3: 01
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

  fn parse(drawing: &str) -> Result<Position, String> {
    drawing
      .parse::<AsciiBoard>()
      .map(|board| board.0)
      .map_err(|error| error.to_string())
  }

  #[test]
  fn redraws_full_board() {
    let drawing = indoc! {"
          0   1   2   3   4   5   6   7   8   9   a   b   c   d   e   f
        +---+---+---+---+---+---+---+---+---+---+---+---+---+---+---+---+
      0 |               |                         0     |               |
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
      f |                   |                       |                   |
        +---+---+---+---+---+---+---+---+---+---+---+---+---+---+---+---+
      actor-2: 0a"};
    assert_eq!(drawing.parse::<AsciiBoard>().unwrap().to_string(), drawing);
  }

  #[rstest]
  #[case::board_corner(
    VALID,
    position(&[0xfd], &[0xdf], [0xee, 0xfe, 0x00, 0x01], 0xff),
  )]
  #[case::walls_on_interior_edges(
    indoc! {"
          7   8
        +---+   +
      a |[2]  1 |
        +   +---+
      b     |
        +---+   +
      actor-0: a9
      actor-3: 7a
    "},
    position(
      &[0xa6, 0xa8, 0xb7],
      &[0x97, 0xa8, 0xb7],
      [0xa9, 0xa8, 0xa7, 0x7a],
      0xa7,
    ),
  )]
  #[case::only_fields(
    "actor-0: 00\nactor-1: 0f\nactor-2: f0\nactor-3: ff\ngoal: 77",
    position(&[], &[], [0x00, 0x0f, 0xf0, 0xff], 0x77),
  )]
  #[case::indented(
    "
          e   f
        +   +---+
      e   0   3 |
        +   +   +
      f   2     |
        +---+---+
      goal: 4a
      actor-1: 33
    ",
    position(&[], &[0xdf], [0xee, 0x33, 0xfe, 0xef], 0x4a),
  )]
  fn parses(#[case] drawing: &str, #[case] expected: Position) {
    assert_eq!(parse(drawing), Ok(expected));
  }

  /// Each case makes one edit to a valid drawing.
  #[rstest]
  #[case::empty(VALID, "\n  \n", "line 1, column 1: the drawing is empty")]
  #[case::missing_column_labels(
    "    e   f\n",
    "",
    "line 1, column 3: expected a field name or four spaces before the column labels, found '+'"
  )]
  #[case::shifted_column_labels(
    "    e   f",
    "   e   f",
    "line 1, column 4: expected four spaces before the column labels, found 'e'"
  )]
  #[case::narrow_column_label_gap(
    "e   f",
    "e  f",
    "line 1, column 6: expected a new line or three spaces before the next column label, found ' '"
  )]
  #[case::column_labels_not_contiguous(
    "e   f",
    "d   f",
    "line 1, column 9: expected label 'e'"
  )]
  #[case::missing_row_label(
    "\ne ",
    "\n  ",
    "line 3, column 1: expected a label from 0 to f, found ' '"
  )]
  #[case::missing_second_row_label(
    "\nf |",
    "\n  |",
    "line 5, column 1: expected a field name or a label from 0 to f, found ' '"
  )]
  #[case::uneven_indentation(
    "\nf |",
    "\n f |",
    "line 5, column 1: expected a field name or a label from 0 to f, found ' '"
  )]
  #[case::missing_indentation(
    VALID,
    "  actor-0: 00\n actor-1: 00",
    "line 2, column 2: expected \" \", found 'a'"
  )]
  #[case::rows_off_the_board(
    "\ne ",
    "\nf ",
    "line 5, column 1: the grid extends past the edge of the board"
  )]
  #[case::open_horizontal_border(
    "+---+---+",
    "+---+   +",
    "line 6, column 8: the border of the board must be drawn as a wall"
  )]
  #[case::open_vertical_border(
    "0     |",
    "0",
    "line 3, column 6: the border of the board must be drawn as a wall"
  )]
  #[case::bad_grid_point(
    "+   +   +",
    "+   -   +",
    "line 4, column 7: expected \"+\", found '-'"
  )]
  #[case::partial_wall_segment(
    "+---+---+",
    "+-- +---+",
    "line 6, column 6: expected \"-\", found ' '"
  )]
  #[case::bad_vertical_wall(
    "f | 1",
    "f │ 1",
    "line 5, column 3: expected \" \" or \"|\", found '│'"
  )]
  #[case::tab(
    "e   0",
    "e  \t0",
    "line 3, column 4: expected \" \" or \"[\", found '\\t'"
  )]
  #[case::bad_actor(
    "e   0",
    "e   4",
    "line 3, column 5: expected \" \" or an actor from 0 to 3, found '4'"
  )]
  #[case::unclosed_goal(
    "[ ]|",
    "[",
    "line 5, column 9: expected \" \" or \"]\", found the end of the line"
  )]
  #[case::unopened_goal(
    "[ ]",
    "  ]",
    "line 5, column 10: expected \" \", found ']'"
  )]
  #[case::long_line(
    "0     |",
    "0     |1",
    "line 3, column 12: expected a new line, found '1'"
  )]
  #[case::no_square_lines(
    VALID,
    "    e\n  +   +",
    "line 2, column 8: expected a new line, found the end of the drawing"
  )]
  #[case::missing_last_wall_line(
    "  +---+---+\n",
    "",
    "line 6, column 1: expected \" \", found 'a'"
  )]
  #[case::drawn_twice(
    "f | 1",
    "f | 0",
    "line 5, column 5: actor-0 is placed more than once"
  )]
  #[case::field_twice(
    "actor-3",
    "actor-2",
    "line 8, column 1: actor-2 is placed more than once"
  )]
  #[case::drawn_and_field(
    "actor-3: 01",
    "goal: ff",
    "line 8, column 1: goal is placed more than once"
  )]
  #[case::unknown_field("actor-2", "e", "line 7, column 1: unknown field 'e'")]
  #[case::blank_line(
    "\nactor-2",
    "\n\nactor-2",
    "line 7, column 1: expected a field name or a label from 0 to f, found the end of the line"
  )]
  #[case::field_without_space(
    "actor-3: 01",
    "actor-3:01",
    "line 8, column 9: expected \" \", found '0'"
  )]
  #[case::field_without_colon(
    "actor-2:",
    "actor-2",
    "line 7, column 8: expected \":\", found ' '"
  )]
  #[case::grid_after_fields(
    "actor-3: 01",
    "+---+",
    "line 8, column 1: expected a field name, found '+'"
  )]
  #[case::missing_field_square(
    "actor-3: 01",
    "actor-3: ",
    "line 8, column 10: expected a lowercase letter or digit, found the end of the line"
  )]
  #[case::bad_field_square(
    "actor-3: 01",
    "actor-3: 001",
    "line 8, column 10: expected a square as two lowercase hex digits"
  )]
  #[case::actor_field_on_drawn_goal(
    "actor-3: 01",
    "actor-3: ff",
    "line 8, column 10: actor-3 must be drawn, because its square is inside the grid"
  )]
  #[case::goal_field_on_drawn_actor(
    "[ ]|\n  +---+---+\n",
    "   |\n  +---+---+\ngoal: ee\n",
    "line 7, column 7: goal must be drawn, because its square is inside the grid"
  )]
  #[case::missing_actor(
    "f | 1",
    "f |  ",
    "line 1, column 1: actor-1 is neither drawn nor given as a field"
  )]
  #[case::missing_goal(
    "[ ]",
    "   ",
    "line 1, column 1: goal is neither drawn nor given as a field"
  )]
  fn rejects(
    #[case] original: &str,
    #[case] edited: &str,
    #[case] expected: &str,
  ) {
    let drawing = VALID.replace(original, edited);
    assert_eq!(parse(&drawing), Err(expected.to_owned()));
  }
}
