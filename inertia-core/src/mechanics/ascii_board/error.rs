use std::fmt;

use itertools::Itertools;
use peg::Parse;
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
  #[error("the drawing is empty")]
  Empty,
  #[error("expected {}, found {found}", .expected.iter().join(" or "))]
  Expected {
    expected: Vec<&'static str>,
    found: Found,
  },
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

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Found {
  Char(char),
  EndOfLine,
  EndOfDrawing,
}

impl Location {
  pub(super) fn of_offset(input: &str, offset: usize) -> Self {
    let position = input.position_repr(offset);
    Self {
      line: position.line,
      column: position.column,
    }
  }
}

impl Found {
  pub(super) fn at_offset(input: &str, offset: usize) -> Self {
    match input[offset..].chars().next() {
      Some('\n') => Self::EndOfLine,
      Some(char) => Self::Char(char),
      None => Self::EndOfDrawing,
    }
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

impl fmt::Display for Found {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    match self {
      Self::Char(char) => write!(f, "{char:?}"),
      Self::EndOfLine => f.write_str("the end of the line"),
      Self::EndOfDrawing => f.write_str("the end of the drawing"),
    }
  }
}
