use std::fmt;
use std::iter;
use std::ops::Range;

use itertools::Itertools;

use super::error::AsciiBoardError;
use super::error::Location;
use super::error::Problem;
use super::text::Text;
use crate::mechanics::Square;
use crate::mechanics::WalledBoard;

const BOARD_SIZE: usize = 16;
const SQUARE_WIDTH: usize = 4;
const SQUARE_HEIGHT: usize = 2;

/// Where the first square is drawn, counted from the column labels.
const FIRST_CENTER: Location = Location { line: 2, column: 4 };

/// The rectangle of the board that is drawn.
pub struct Grid {
  rows: Range<usize>,
  cols: Range<usize>,
  first_line: usize,
}

pub struct DrawnSquare {
  pub actor: Option<u8>,
  pub is_goal: bool,
}

impl Grid {
  pub const FULL: Self = Self {
    rows: 0..BOARD_SIZE,
    cols: 0..BOARD_SIZE,
    first_line: 0,
  };

  pub fn locate(text: &Text) -> Result<Self, AsciiBoardError> {
    let lines = text.grid_lines();
    let col_label = Location {
      line: lines.start,
      column: FIRST_CENTER.column,
    };
    let row_label = Location {
      line: lines.start + FIRST_CENTER.line,
      column: 0,
    };
    let first_col = text.label(col_label)?;
    let first_row = text.label(row_label)?;

    let header_width = text.line(lines.start).chars().count();
    let col_count = (header_width - FIRST_CENTER.column).div_ceil(SQUARE_WIDTH);
    // A row that is cut short still counts, so that its missing lines are
    // reported.
    let row_count = ((lines.len() - 1) / SQUARE_HEIGHT).max(1);

    if first_col + col_count > BOARD_SIZE {
      let columns_on_board = (BOARD_SIZE - first_col) * SQUARE_WIDTH;
      let off_board = Location {
        column: col_label.column + columns_on_board,
        ..col_label
      };
      return Err(off_board.error(Problem::OffBoard));
    }
    if first_row + row_count > BOARD_SIZE {
      let lines_on_board = (BOARD_SIZE - first_row) * SQUARE_HEIGHT;
      let off_board = Location {
        line: row_label.line + lines_on_board,
        ..row_label
      };
      return Err(off_board.error(Problem::OffBoard));
    }
    Ok(Self {
      rows: first_row..first_row + row_count,
      cols: first_col..first_col + col_count,
      first_line: lines.start,
    })
  }

  /// Reads the walls, then draws the grid again and compares it to the text.
  /// Anything that was not understood shows up as a difference.
  pub fn read_walls(
    &self,
    text: &Text,
  ) -> Result<WalledBoard, AsciiBoardError> {
    let mut walled_board = WalledBoard::EMPTY;
    for square in self.squares() {
      let Location { line, column } = self.center_of(square);
      walled_board.set_wall_up(square, text.char(line - 1, column) == '-');
      walled_board.set_wall_down(square, text.char(line + 1, column) == '-');
      walled_board.set_wall_left(square, text.char(line, column - 2) == '|');
      walled_board.set_wall_right(square, text.char(line, column + 2) == '|');
    }
    let redrawn =
      self.draw(&walled_board, |square| self.read_square(text, square));
    for (line, expected) in (self.first_line..).zip(redrawn) {
      text.expect_line(line, &expected)?;
    }
    Ok(walled_board)
  }

  pub fn read_square(&self, text: &Text, square: Square) -> DrawnSquare {
    let Location { line, column } = self.center_of(square);
    DrawnSquare {
      actor: text.char(line, column).to_digit(4).map(|actor| actor as u8),
      is_goal: text.char(line, column - 1) == '[',
    }
  }

  pub fn draw(
    &self,
    walled_board: &WalledBoard,
    drawn_square: impl Fn(Square) -> DrawnSquare,
  ) -> Vec<String> {
    let labels = self.cols.clone().map(|col| format!("{col:x}")).join("   ");
    let rows = self.rows.clone().flat_map(|row| {
      let squares = self
        .squares_in(row)
        .map(|square| {
          let wall = side_wall(walled_board.get_wall_left(square, true));
          format!("{wall}{}", drawn_square(square))
        })
        .join("");
      let last_square = Square::from_row_col(row, self.cols.end - 1);
      let last_wall = side_wall(walled_board.get_wall_right(last_square, true));
      [
        self.wall_line(row, |square| walled_board.get_wall_up(square, true)),
        format!("{row:x} {squares}{last_wall}"),
      ]
    });
    let bottom = self.wall_line(self.rows.end - 1, |square| {
      walled_board.get_wall_down(square, true)
    });
    iter::once(format!("    {labels}"))
      .chain(rows)
      .chain([bottom])
      .collect()
  }

  fn wall_line(&self, row: usize, is_wall: impl Fn(Square) -> bool) -> String {
    let walls = self
      .squares_in(row)
      .map(|square| if is_wall(square) { "---" } else { "   " })
      .join("+");
    format!("  +{walls}+")
  }

  fn squares_in(&self, row: usize) -> impl Iterator<Item = Square> {
    let cols = self.cols.clone();
    cols.map(move |col| Square::from_row_col(row, col))
  }

  pub fn squares(&self) -> impl Iterator<Item = Square> {
    self.rows.clone().flat_map(|row| self.squares_in(row))
  }

  pub fn contains(&self, square: Square) -> bool {
    let (row, col) = square.as_row_col();
    self.rows.contains(&row) && self.cols.contains(&col)
  }

  /// Where the actor on a square is drawn.
  pub fn center_of(&self, square: Square) -> Location {
    let (row, col) = square.as_row_col();
    let lines_down = (row - self.rows.start) * SQUARE_HEIGHT;
    let columns_right = (col - self.cols.start) * SQUARE_WIDTH;
    Location {
      line: self.first_line + FIRST_CENTER.line + lines_down,
      column: FIRST_CENTER.column + columns_right,
    }
  }
}

fn side_wall(is_wall: bool) -> char {
  if is_wall { '|' } else { ' ' }
}

impl fmt::Display for DrawnSquare {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    let actor = self.actor.map_or(" ".to_owned(), |actor| actor.to_string());
    if self.is_goal {
      return write!(f, "[{actor}]");
    }
    write!(f, " {actor} ")
  }
}
