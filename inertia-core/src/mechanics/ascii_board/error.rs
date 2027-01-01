use std::fmt;

use peg::Parse;
use peg::error::ExpectedSet;
use peg::error::ParseError;
use peg::str::LineCol;
use thiserror::Error;

#[derive(Error, Clone, Debug, PartialEq, Eq)]
#[error("{location}: {kind}")]
pub struct AsciiBoardError {
  pub location: Location,
  pub kind: AsciiBoardErrorKind,
}

/// A place in the input. Lines and columns start at 1.
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub struct Location {
  pub line: usize,
  pub column: usize,
}

#[derive(Error, Clone, Debug, PartialEq, Eq)]
pub enum AsciiBoardErrorKind {
  #[error("expected {0}")]
  Expected(ExpectedSet),
  #[error("expected label '{0:x}'")]
  LabelOrder(usize),
  #[error("the grid extends past the edge of the board")]
  OffBoard,
  #[error("the border of the board must be drawn as a wall")]
  OpenBorder,
  #[error("unknown field '{0}'")]
  UnknownField(String),
  #[error("expected a square as two lowercase hex digits")]
  BadSquare,
  #[error("{0} must be drawn, because its square is inside the grid")]
  FieldInsideGrid(Marker),
  #[error("{0} is placed more than once")]
  PlacedTwice(Marker),
  #[error("{0} is neither drawn nor given as a field")]
  Missing(Marker),
}

#[derive(Copy, Clone, Debug, PartialEq, Eq, Hash)]
pub enum Marker {
  Actor(u8),
  Goal,
}

impl Location {
  pub(super) fn of_offset(input: &str, offset: usize) -> Self {
    input.position_repr(offset).into()
  }

  pub(super) fn error(self, kind: AsciiBoardErrorKind) -> AsciiBoardError {
    AsciiBoardError {
      location: self,
      kind,
    }
  }
}

impl From<LineCol> for Location {
  fn from(LineCol { line, column, .. }: LineCol) -> Self {
    Self { line, column }
  }
}

impl From<ParseError<LineCol>> for AsciiBoardError {
  fn from(ParseError { location, expected }: ParseError<LineCol>) -> Self {
    Location::from(location).error(AsciiBoardErrorKind::Expected(expected))
  }
}

impl fmt::Display for Location {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    write!(f, "line {}, column {}", self.line, self.column)
  }
}

impl fmt::Display for Marker {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    match self {
      Self::Actor(actor) => write!(f, "actor-{actor}"),
      Self::Goal => f.write_str("goal"),
    }
  }
}
