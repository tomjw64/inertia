use thiserror::Error;

use super::marker::Marker;

#[derive(Error, Clone, Debug, PartialEq, Eq)]
pub enum AsciiBoardError {
  #[error("no grid")]
  NoGrid,
  #[error("{0} is neither drawn nor given as a field")]
  Missing(Marker),
  #[error("line {}, column {}: {problem}", .location.line + 1, .location.column + 1)]
  Misplaced {
    location: Location,
    problem: Problem,
  },
}

/// A place in the input. Lines and columns start at 0.
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub struct Location {
  pub line: usize,
  pub column: usize,
}

#[derive(Error, Clone, Debug, PartialEq, Eq)]
pub enum Problem {
  #[error("expected {expected:?}, found {found:?}")]
  Unexpected { expected: char, found: char },
  #[error("expected the end of the line, found {0:?}")]
  LongLine(char),
  #[error("expected a label from 0 to f, found {0:?}")]
  BadLabel(char),
  #[error("the grid extends past the edge of the board")]
  OffBoard,
  #[error("expected a field such as 'goal: 2a'")]
  BadField,
  #[error("unknown field '{0}', expected goal or actor-0 to actor-3")]
  UnknownField(String),
  #[error("expected a square as two hex digits, such as 2a")]
  BadSquare,
  #[error("{0} must be drawn, because its square is inside the grid")]
  FieldInsideGrid(Marker),
  #[error("{0} is placed more than once")]
  PlacedTwice(Marker),
}

impl Location {
  pub(super) fn error(self, problem: Problem) -> AsciiBoardError {
    AsciiBoardError::Misplaced {
      location: self,
      problem,
    }
  }
}
