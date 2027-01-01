use std::fmt;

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
  #[error("expected {expected}, found {found}")]
  Expected { expected: Expected, found: Found },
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
pub enum Expected {
  Char(char),
  Either(char, char),
  ActorOrSpace,
  HexDigit,
  FieldName,
  FieldValue,
  EndOfLine,
}

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Found {
  Char(char),
  EndOfLine,
  EndOfGrid,
}

impl Location {
  pub(super) const START: Self = Self { line: 1, column: 1 };

  pub(super) fn error(self, kind: AsciiBoardErrorKind) -> AsciiBoardError {
    AsciiBoardError {
      location: self,
      kind,
    }
  }
}

impl Expected {
  pub(super) fn accepts(self, char: char) -> bool {
    match self {
      Self::Char(expected) => char == expected,
      Self::Either(a, b) => char == a || char == b,
      Self::ActorOrSpace => matches!(char, '0'..='3' | ' '),
      Self::HexDigit => matches!(char, '0'..='9' | 'a'..='f'),
      Self::FieldName => char.is_ascii_lowercase(),
      Self::FieldValue => matches!(char, 'a'..='z' | '0'..='9'),
      Self::EndOfLine => false,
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

impl fmt::Display for Expected {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    match self {
      Self::Char(char) => write!(f, "{char:?}"),
      Self::Either(a, b) => write!(f, "{a:?} or {b:?}"),
      Self::ActorOrSpace => f.write_str("an actor from 0 to 3 or ' '"),
      Self::HexDigit => f.write_str("a lowercase hex digit"),
      Self::FieldName => f.write_str("a field name"),
      Self::FieldValue => f.write_str("a lowercase letter or digit"),
      Self::EndOfLine => f.write_str("the end of the line"),
    }
  }
}

impl fmt::Display for Found {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    match self {
      Self::Char(char) => write!(f, "{char:?}"),
      Self::EndOfLine => f.write_str("the end of the line"),
      Self::EndOfGrid => f.write_str("the end of the grid"),
    }
  }
}
