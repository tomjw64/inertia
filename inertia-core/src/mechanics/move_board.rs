use core::fmt;

use crate::mechanics::ActorSquares;
use crate::mechanics::BitBoard;
use crate::mechanics::Direction;
use crate::mechanics::Square;
use crate::mechanics::WalledBoard;

#[repr(align(64))]
#[derive(Copy, Clone)]
pub struct MoveBoard {
  pub(crate) up_blockers: BitBoard,
  pub(crate) down_blockers: BitBoard,
  pub(crate) right_blockers: BitBoard,
  pub(crate) left_blockers: BitBoard,
}

impl MoveBoard {
  pub const EMPTY: Self = Self {
    up_blockers: BitBoard::ZERO,
    down_blockers: BitBoard::ZERO,
    left_blockers: BitBoard::ZERO,
    right_blockers: BitBoard::ZERO,
  };

  pub fn get_movement_ray(
    &self,
    actor_square: Square,
    actor_squares: ActorSquares,
    direction: Direction,
  ) -> BitBoard {
    let move_destination =
      self.get_move_destination(actor_square, actor_squares, direction);
    let mut ray = BitBoard::ZERO;
    match direction {
      Direction::Up => {
        for index in (move_destination.0..=actor_square.0).step_by(16) {
          ray.set_square(Square(index));
        }
      }
      Direction::Down => {
        for index in (actor_square.0..=move_destination.0).step_by(16) {
          ray.set_square(Square(index));
        }
      }
      Direction::Left => {
        for index in move_destination.0..=actor_square.0 {
          ray.set_square(Square(index));
        }
      }
      Direction::Right => {
        for index in actor_square.0..=move_destination.0 {
          ray.set_square(Square(index));
        }
      }
    }
    ray
  }

  pub fn get_unimpeded_movement_ray_squares(
    &self,
    actor_square: Square,
    direction: Direction,
  ) -> Vec<Square> {
    let mut result = Vec::with_capacity(16);
    let move_destination =
      self.get_unimpeded_move_destination(actor_square, direction);
    match direction {
      Direction::Up => {
        for index in (move_destination.0..=actor_square.0).step_by(16).rev() {
          result.push(Square(index));
        }
      }
      Direction::Down => {
        for index in (actor_square.0..=move_destination.0).step_by(16) {
          result.push(Square(index));
        }
      }
      Direction::Left => {
        for index in (move_destination.0..=actor_square.0).rev() {
          result.push(Square(index));
        }
      }
      Direction::Right => {
        for index in actor_square.0..=move_destination.0 {
          result.push(Square(index));
        }
      }
    }
    result
  }

  pub fn get_unimpeded_move_destination(
    &self,
    actor_square: Square,
    direction: Direction,
  ) -> Square {
    let (row, col) = actor_square.as_row_col_u8();
    match direction {
      Direction::Up => {
        let blockers = self.up_blockers.0[col as usize];
        let dest_transposed_col = solve_line_decreasing(blockers, row);
        Square::from_row_col_u8(dest_transposed_col, col)
      }
      Direction::Down => {
        let blockers = self.down_blockers.0[col as usize];
        let dest_transposed_col = solve_line_increasing(blockers, row);
        Square::from_row_col_u8(dest_transposed_col, col)
      }
      Direction::Left => {
        let blockers = self.left_blockers.0[row as usize];
        let dest_col = solve_line_decreasing(blockers, col);
        Square::from_row_col_u8(row, dest_col)
      }
      Direction::Right => {
        let blockers = self.right_blockers.0[row as usize];
        let dest_col = solve_line_increasing(blockers, col);
        Square::from_row_col_u8(row, dest_col)
      }
    }
  }

  pub fn get_all_actor_move_destinations(
    &self,
    actor_squares: ActorSquares,
  ) -> [[Square; 4]; 4] {
    let mut col_occupancy = [0u16; 16];
    let mut row_occupancy = [0u16; 16];
    for square in actor_squares.0 {
      let (row, col) = square.as_row_col_u8();
      col_occupancy[col as usize] |= 1u16 << row;
      row_occupancy[row as usize] |= 1u16 << col;
    }

    let mut result = [[Square(0); 4]; 4];
    for (actor_index, &square) in actor_squares.0.iter().enumerate() {
      let (row, col) = square.as_row_col_u8();

      let col_occupancy_line = col_occupancy[col as usize];
      let up_line = self.up_blockers.0[col as usize] | col_occupancy_line;
      let down_line = self.down_blockers.0[col as usize] | col_occupancy_line;

      let row_occupancy_line = row_occupancy[row as usize];
      let left_line = self.left_blockers.0[row as usize] | row_occupancy_line;
      let right_line = self.right_blockers.0[row as usize] | row_occupancy_line;

      let dest_row = solve_line_decreasing(up_line, row);
      let up_move = Square((dest_row << 4) | col);

      let dest_row = solve_line_increasing(down_line, row);
      let down_move = Square((dest_row << 4) | col);

      let dest_col = solve_line_decreasing(left_line, col);
      let left_move = Square((row << 4) | dest_col);

      let dest_col = solve_line_increasing(right_line, col);
      let right_move = Square((row << 4) | dest_col);
      result[actor_index] = [up_move, down_move, left_move, right_move];
    }
    result
  }

  pub fn get_move_destination(
    &self,
    actor_square: Square,
    actor_squares: ActorSquares,
    direction: Direction,
  ) -> Square {
    let (row, col) = actor_square.as_row_col_u8();

    match direction {
      Direction::Up => {
        let wall_blockers = self.up_blockers.0[col as usize];
        let mut actor_blockers = 0u16;
        for sq in actor_squares.0 {
          if sq.0 % 16 == col {
            actor_blockers |= 1 << (sq.0 / 16);
          }
        }
        let dest_row =
          solve_line_decreasing(wall_blockers | actor_blockers, row);
        Square((dest_row << 4) | col)
      }
      Direction::Down => {
        let wall_blockers = self.down_blockers.0[col as usize];
        let mut actor_blockers = 0u16;
        for sq in actor_squares.0 {
          if sq.0 % 16 == col {
            actor_blockers |= 1 << (sq.0 / 16);
          }
        }
        let dest_row =
          solve_line_increasing(wall_blockers | actor_blockers, row);
        Square((dest_row << 4) | col)
      }
      Direction::Left => {
        let wall_blockers = self.left_blockers.0[row as usize];
        let mut actor_blockers = 0u16;
        for sq in actor_squares.0 {
          if sq.0 / 16 == row {
            actor_blockers |= 1 << (sq.0 % 16);
          }
        }
        let dest_col =
          solve_line_decreasing(wall_blockers | actor_blockers, col);
        Square((row << 4) | dest_col)
      }
      Direction::Right => {
        let wall_blockers = self.right_blockers.0[row as usize];
        let mut actor_blockers = 0u16;
        for sq in actor_squares.0 {
          if sq.0 / 16 == row {
            actor_blockers |= 1 << (sq.0 % 16);
          }
        }
        let dest_col =
          solve_line_increasing(wall_blockers | actor_blockers, col);
        Square((row << 4) | dest_col)
      }
    }
  }
}

#[inline]
fn solve_line_increasing(blockers: u16, start: u8) -> u8 {
  let mask = u16::MAX << start << 1;
  let relevant_blockers = blockers & mask;
  (relevant_blockers.trailing_zeros() as u8).wrapping_sub(1)
}

#[inline]
fn solve_line_decreasing(blockers: u16, start: u8) -> u8 {
  let mask = (1u16 << start).wrapping_sub(1);
  let relevant_blockers = blockers & mask;
  (16 - relevant_blockers.leading_zeros()) as u8
}

impl fmt::Debug for MoveBoard {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    f.debug_struct("MoveBoard")
      .field("up_blockers", &self.up_blockers)
      .field("down_blockers", &self.down_blockers)
      .field("left_blockers", &self.left_blockers)
      .field("right_blockers", &self.right_blockers)
      .finish()
  }
}

impl From<&WalledBoard> for MoveBoard {
  fn from(walled_board: &WalledBoard) -> Self {
    let mut move_board = MoveBoard::EMPTY;

    for (col, walls) in walled_board.horizontal.iter().enumerate() {
      let mut up_row_bits = 0u16;
      let mut down_row_bits = 0u16;

      for (row, &present) in walls.iter().enumerate() {
        if present {
          // Wall between row and row+1
          // Up blocker: row
          up_row_bits |= 1 << row;
          // Down blocker: row+1
          down_row_bits |= 1 << (row + 1);
        }
      }
      // Store transposed: column becomes row, row bits become column bits
      move_board.up_blockers.0[col] = up_row_bits;
      move_board.down_blockers.0[col] = down_row_bits;
    }

    for (row, walls) in walled_board.vertical.iter().enumerate() {
      let mut left_row_bits = 0u16;
      let mut right_row_bits = 0u16;

      for (col, &present) in walls.iter().enumerate() {
        if present {
          // Wall between col and col+1
          // Left blocker: col
          left_row_bits |= 1 << col;
          // Right blocker: col+1
          right_row_bits |= 1 << (col + 1);
        }
      }
      move_board.left_blockers.0[row] = left_row_bits;
      move_board.right_blockers.0[row] = right_row_bits;
    }

    move_board
  }
}

#[cfg(test)]
mod test {
  use super::*;

  #[test]
  fn test_up_unblocked() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(250),
        ActorSquares([Square(0); 4]),
        Direction::Up
      ),
      Square(10)
    );
  }

  #[test]
  fn test_up_blocked_by_occupied() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(250),
        ActorSquares([Square(26); 4]),
        Direction::Up
      ),
      Square(42)
    );
  }

  #[test]
  fn test_up_blocked_by_multiple() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(250),
        ActorSquares([Square(26), Square(26), Square(58), Square(58)]),
        Direction::Up
      ),
      Square(74)
    );
  }

  #[test]
  fn test_up_zero() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(0),
        ActorSquares([Square(255); 4]),
        Direction::Up
      ),
      Square(0)
    );
  }

  #[test]
  fn test_up_max() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(255),
        ActorSquares([Square(0); 4]),
        Direction::Up
      ),
      Square(15)
    );
  }

  #[test]
  fn test_down_unblocked() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(10),
        ActorSquares([Square(0); 4]),
        Direction::Down
      ),
      Square(250)
    );
  }

  #[test]
  fn test_down_blocked_by_occupied() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(10),
        ActorSquares([Square(42); 4]),
        Direction::Down
      ),
      Square(26)
    );
  }

  #[test]
  fn test_down_blocked_by_multiple() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(10),
        ActorSquares([Square(234), Square(234), Square(202), Square(202)]),
        Direction::Down
      ),
      Square(186)
    );
  }

  #[test]
  fn test_down_zero() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(0),
        ActorSquares([Square(255); 4]),
        Direction::Down
      ),
      Square(240)
    );
  }

  #[test]
  fn test_down_max() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(255),
        ActorSquares([Square(0); 4]),
        Direction::Down
      ),
      Square(255)
    );
  }

  #[test]
  fn test_left_unblocked() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(79),
        ActorSquares([Square(0); 4]),
        Direction::Left
      ),
      Square(64)
    );
  }

  #[test]
  fn test_left_blocked_by_occupied() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(79),
        ActorSquares([Square(68); 4]),
        Direction::Left
      ),
      Square(69)
    );
  }

  #[test]
  fn test_left_blocked_by_multiple() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(79),
        ActorSquares([Square(68), Square(68), Square(73), Square(73)]),
        Direction::Left
      ),
      Square(74)
    );
  }

  #[test]
  fn test_left_zero() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(0),
        ActorSquares([Square(255); 4]),
        Direction::Left
      ),
      Square(0)
    );
  }

  #[test]
  fn test_left_max() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(255),
        ActorSquares([Square(0); 4]),
        Direction::Left
      ),
      Square(240)
    );
  }

  #[test]
  fn test_right_unblocked() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(64),
        ActorSquares([Square(0); 4]),
        Direction::Right
      ),
      Square(79)
    );
  }

  #[test]
  fn test_right_blocked_by_occupied() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(64),
        ActorSquares([Square(70); 4]),
        Direction::Right
      ),
      Square(69)
    );
  }

  #[test]
  fn test_right_blocked_by_multiple() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(64),
        ActorSquares([Square(66), Square(66), Square(70), Square(70)]),
        Direction::Right
      ),
      Square(65)
    );
  }

  #[test]
  fn test_right_zero() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(0),
        ActorSquares([Square(255); 4]),
        Direction::Right
      ),
      Square(15)
    );
  }

  #[test]
  fn test_right_max() {
    assert_eq!(
      MoveBoard::EMPTY.get_move_destination(
        Square(255),
        ActorSquares([Square(0); 4]),
        Direction::Right
      ),
      Square(255)
    );
  }
}
