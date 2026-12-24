use std::fmt;
use std::ops::Range;
use std::str::FromStr;

use crate::mechanics::ActorSquares;
use crate::mechanics::Position;
use crate::mechanics::Square;
use crate::mechanics::WalledBoard;
use itertools::Itertools;
use thiserror::Error;

const BOARD_SIZE: usize = 16;
const SQUARE_WIDTH: usize = 4;
const LABEL_WIDTH: usize = 2;

/// A position that can be drawn, because no two actors share a square.
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub struct AsciiBoard(Position);

#[derive(Error, Copy, Clone, Debug, PartialEq, Eq)]
#[error("actors {0} and {1} share a square")]
pub struct SharedSquareError(pub u8, pub u8);

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Marker {
  Actor(u8),
  Goal,
}

#[derive(Error, Clone, Debug, PartialEq, Eq)]
#[error("line {line}, column {column}: {kind}")]
pub struct AsciiBoardError {
  pub line: usize,
  pub column: usize,
  pub kind: AsciiBoardErrorKind,
}

#[derive(Error, Clone, Debug, PartialEq, Eq)]
pub enum AsciiBoardErrorKind {
  #[error("no drawing")]
  Empty,
  #[error("expected {expected}, found {found}")]
  Expected { expected: Expected, found: Found },
  #[error("{0} is placed more than once")]
  PlacedTwice(Marker),
  #[error(transparent)]
  SharedSquare(SharedSquareError),
  #[error("unknown field `{0}`")]
  UnknownField(String),
  #[error("expected a square as two hex digits")]
  BadSquare,
  #[error("{0} must be drawn, because its square is inside the grid")]
  FieldInsideGrid(Marker),
  #[error("{0} is neither drawn nor given as a field")]
  Missing(Marker),
}

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Expected {
  Char(char),
  Either(char, char),
  ActorOrSpace,
  HexDigit,
  FieldName,
  EndOfLine,
  EndOfGrid,
}

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Found {
  Char(char),
  EndOfLine,
  EndOfGrid,
}

impl TryFrom<Position> for AsciiBoard {
  type Error = SharedSquareError;

  fn try_from(position: Position) -> Result<Self, Self::Error> {
    let shared = (0u8..)
      .zip(position.actor_squares.0)
      .tuple_combinations()
      .find(|((_, a), (_, b))| a == b);
    match shared {
      Some(((a, _), (b, _))) => Err(SharedSquareError(a, b)),
      None => Ok(Self(position)),
    }
  }
}

impl From<AsciiBoard> for Position {
  fn from(board: AsciiBoard) -> Self {
    board.0
  }
}

impl fmt::Display for AsciiBoard {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    let labels = (0..BOARD_SIZE).map(|col| format!("{col:x}")).join("   ");
    write!(f, "    {labels}")?;
    for row in 0..BOARD_SIZE {
      write!(f, "\n{}\n{}", self.wall_line(row), self.square_line(row))?;
    }
    write!(f, "\n{}", self.wall_line(BOARD_SIZE))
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
      .0
      .actor_squares
      .0
      .iter()
      .position(|&actor_square| actor_square == square)
      .map_or(" ".to_owned(), |actor| actor.to_string());
    if self.0.goal == square {
      format!("[{actor}]")
    } else {
      format!(" {actor} ")
    }
  }
}

impl FromStr for AsciiBoard {
  type Err = AsciiBoardError;

  fn from_str(input: &str) -> Result<Self, Self::Err> {
    let lines = (1..)
      .zip(input.split('\n'))
      .map(|(number, text)| Line::new(number, text))
      .collect_vec();
    let fields_start =
      lines.iter().position(Line::is_field).unwrap_or(lines.len());
    let (grid_lines, field_lines) = lines.split_at(fields_start);

    let grid = Grid::parse(trim_blank_lines(grid_lines))?;
    let markers = field_lines
      .iter()
      .filter(|line| !line.is_blank())
      .try_fold(grid.markers.clone(), |markers, line| {
        let marker = parse_field(line, &grid, &markers)?;
        Ok([markers, vec![marker]].concat())
      })?;

    let square_of = |marker: Marker| {
      find_square(&markers, marker)
        .ok_or_else(|| error_at_start(AsciiBoardErrorKind::Missing(marker)))
    };
    Ok(Self(Position {
      walled_board: grid.walled_board,
      actor_squares: ActorSquares([
        square_of(Marker::Actor(0))?,
        square_of(Marker::Actor(1))?,
        square_of(Marker::Actor(2))?,
        square_of(Marker::Actor(3))?,
      ]),
      goal: square_of(Marker::Goal)?,
    }))
  }
}

struct Grid {
  rows: Range<usize>,
  cols: Range<usize>,
  walled_board: WalledBoard,
  markers: Vec<(Marker, Square)>,
}

impl Grid {
  fn parse(lines: &[Line]) -> Result<Self, AsciiBoardError> {
    let (frame, lines) = Frame::parse(lines)?;
    let mut walled_board = WalledBoard::EMPTY;
    let mut markers = Vec::new();
    for (index, line) in lines.iter().enumerate() {
      let row = frame.first_row + index / 2;
      if index % 2 == 0 {
        for col in frame.parse_wall_line(line, row)? {
          walled_board.col_mut(col)[row - 1] = true;
        }
        continue;
      }
      for col in frame.parse_square_line(line, row, &mut markers)? {
        walled_board.row_mut(row)[col - 1] = true;
      }
    }
    Ok(Self {
      rows: frame.first_row..frame.first_row + lines.len() / 2,
      cols: frame.cols,
      walled_board,
      markers,
    })
  }

  fn contains(&self, square: Square) -> bool {
    let (row, col) = square.as_row_col();
    self.rows.contains(&row) && self.cols.contains(&col)
  }
}

/// Where a drawing sits on the board and whether it has labels.
struct Frame {
  is_labeled: bool,
  first_row: usize,
  cols: Range<usize>,
}

impl Frame {
  /// Returns the lines of the grid without the column labels.
  fn parse(lines: &[Line]) -> Result<(Self, &[Line]), AsciiBoardError> {
    let (first, rest) = lines
      .split_first()
      .ok_or_else(|| error_at_start(AsciiBoardErrorKind::Empty))?;
    let is_labeled = first.first_visible_char() != Some('+');
    let (cols, lines) = if is_labeled {
      (parse_column_labels(first)?, rest)
    } else {
      (unlabeled_cols(first), lines)
    };
    let first_row = match lines.get(1) {
      Some(line) if is_labeled => line.expect_hex_digit(0)?,
      _ => 0,
    };
    let frame = Self {
      is_labeled,
      first_row,
      cols,
    };

    let is_complete = lines.len() >= 3 && lines.len() % 2 == 1;
    if !is_complete {
      let last_line = lines.last().unwrap_or(first).number;
      return Err(frame.incomplete(last_line, lines.len()));
    }
    Ok((frame, lines))
  }

  fn incomplete(&self, last_line: usize, line_count: usize) -> AsciiBoardError {
    let (index, expected) = match (line_count % 2, self.is_labeled) {
      (0, _) => (self.start(), Expected::Char('+')),
      (_, true) => (0, Expected::HexDigit),
      (_, false) => (0, Expected::Char('|')),
    };
    AsciiBoardError {
      line: last_line + 1,
      column: index + 1,
      kind: AsciiBoardErrorKind::Expected {
        expected,
        found: Found::EndOfGrid,
      },
    }
  }

  fn start(&self) -> usize {
    if self.is_labeled { LABEL_WIDTH } else { 0 }
  }

  fn end(&self) -> usize {
    self.start() + self.cols.len() * SQUARE_WIDTH
  }

  fn cols_with_index(&self) -> impl Iterator<Item = (usize, usize)> {
    self
      .cols
      .clone()
      .zip((self.start()..).step_by(SQUARE_WIDTH))
  }

  fn expect_label(
    &self,
    line: &Line,
    label: char,
  ) -> Result<(), AsciiBoardError> {
    if self.is_labeled {
      line.expect(0, Expected::Char(label))?;
      line.expect(1, Expected::Char(' '))?;
    }
    Ok(())
  }

  /// Returns the columns that have an interior wall above `row`.
  fn parse_wall_line(
    &self,
    line: &Line,
    row: usize,
  ) -> Result<Vec<usize>, AsciiBoardError> {
    self.expect_label(line, ' ')?;
    let walls = self
      .cols_with_index()
      .map(|(col, index)| {
        line.expect(index, Expected::Char('+'))?;
        let is_wall = line.expect_wall_segment(index + 1, is_border(row))?;
        Ok((is_wall && !is_border(row)).then_some(col))
      })
      .flatten_ok()
      .try_collect()?;
    line.expect(self.end(), Expected::Char('+'))?;
    line.expect_end(self.end() + 1)?;
    Ok(walls)
  }

  /// Adds the markers in `row` to `markers` and returns the columns that have
  /// an interior wall to their left.
  fn parse_square_line(
    &self,
    line: &Line,
    row: usize,
    markers: &mut Vec<(Marker, Square)>,
  ) -> Result<Vec<usize>, AsciiBoardError> {
    if row >= BOARD_SIZE {
      return Err(line.unexpected(0, Expected::EndOfGrid));
    }
    self.expect_label(line, hex_digit(row))?;
    let expect_wall = |col: usize, index: usize| {
      let is_wall = line.expect_wall(index, '|', is_border(col))?;
      Ok((is_wall && !is_border(col)).then_some(col))
    };

    let mut walls = Vec::new();
    for (col, index) in self.cols_with_index() {
      walls.extend(expect_wall(col, index)?);
      for marker in line.expect_square(index + 1)? {
        if find_square(markers, marker).is_some() {
          let kind = AsciiBoardErrorKind::PlacedTwice(marker);
          return Err(line.error(index + 2, kind));
        }
        markers.push((marker, Square::from_row_col(row, col)));
      }
    }
    walls.extend(expect_wall(self.cols.end, self.end())?);
    line.expect_end(self.end() + 1)?;
    Ok(walls)
  }
}

fn unlabeled_cols(top: &Line) -> Range<usize> {
  let segments = (top.trimmed_len() - 1).div_ceil(SQUARE_WIDTH);
  0..segments.clamp(1, BOARD_SIZE)
}

fn parse_column_labels(header: &Line) -> Result<Range<usize>, AsciiBoardError> {
  let first_label = LABEL_WIDTH + SQUARE_WIDTH / 2;
  for index in 0..first_label {
    header.expect(index, Expected::Char(' '))?;
  }
  let first_col = header.expect_hex_digit(first_label)?;
  for index in first_label + 1..header.trimmed_len() {
    let offset = index - first_label;
    let col = first_col + offset / SQUARE_WIDTH;
    let expected = match offset % SQUARE_WIDTH {
      0 if col >= BOARD_SIZE => Expected::EndOfLine,
      0 => Expected::Char(hex_digit(col)),
      _ => Expected::Char(' '),
    };
    header.expect(index, expected)?;
  }
  let label_count = (header.trimmed_len() - first_label).div_ceil(SQUARE_WIDTH);
  Ok(first_col..first_col + label_count)
}

fn parse_field(
  line: &Line,
  grid: &Grid,
  markers: &[(Marker, Square)],
) -> Result<(Marker, Square), AsciiBoardError> {
  let key_start = line.skip_spaces(0);
  let key = line.word_at(key_start);
  if !key.starts_with(|char: char| char.is_ascii_alphabetic()) {
    return Err(line.unexpected(key_start, Expected::FieldName));
  }
  let colon = line.skip_spaces(key_start + key.len());
  line.expect(colon, Expected::Char(':'))?;
  let marker = match key.as_str() {
    "actor-0" => Marker::Actor(0),
    "actor-1" => Marker::Actor(1),
    "actor-2" => Marker::Actor(2),
    "actor-3" => Marker::Actor(3),
    "goal" => Marker::Goal,
    _ => {
      let kind = AsciiBoardErrorKind::UnknownField(key);
      return Err(line.error(key_start, kind));
    }
  };

  let value_start = line.skip_spaces(colon + 1);
  let value_end = line.trimmed_len().max(value_start);
  let digits = line.chars[value_start..value_end]
    .iter()
    .map(|char| char.to_digit(16))
    .collect_vec();
  let &[Some(row), Some(col)] = digits.as_slice() else {
    return Err(line.error(value_start, AsciiBoardErrorKind::BadSquare));
  };
  let square = Square::from_row_col(row as usize, col as usize);

  if find_square(markers, marker).is_some() {
    let kind = AsciiBoardErrorKind::PlacedTwice(marker);
    return Err(line.error(key_start, kind));
  }
  if grid.contains(square) {
    let kind = AsciiBoardErrorKind::FieldInsideGrid(marker);
    return Err(line.error(value_start, kind));
  }
  let shared =
    markers
      .iter()
      .find_map(|&(other, other_square)| match (other, marker) {
        (Marker::Actor(a), Marker::Actor(b)) if other_square == square => {
          Some(SharedSquareError(a, b))
        }
        _ => None,
      });
  match shared {
    Some(shared) => {
      Err(line.error(value_start, AsciiBoardErrorKind::SharedSquare(shared)))
    }
    None => Ok((marker, square)),
  }
}

struct Line {
  number: usize,
  chars: Vec<char>,
}

impl Line {
  fn new(number: usize, text: &str) -> Self {
    let text = text.strip_suffix('\r').unwrap_or(text);
    Self {
      number,
      chars: text.chars().collect(),
    }
  }

  fn trimmed_len(&self) -> usize {
    self
      .chars
      .iter()
      .rposition(|&char| char != ' ')
      .map_or(0, |index| index + 1)
  }

  fn is_blank(&self) -> bool {
    self.trimmed_len() == 0
  }

  fn first_visible_char(&self) -> Option<char> {
    self.chars.get(self.skip_spaces(0)).copied()
  }

  /// Column labels and row labels are single letters, so a field starts with a
  /// longer word or has a colon after its first letter.
  fn is_field(&self) -> bool {
    let start = self.skip_spaces(0);
    let word = self.word_at(start);
    let after_word = self.skip_spaces(start + word.len());
    word.starts_with(|char: char| char.is_ascii_alphabetic())
      && (word.len() > 1 || self.chars.get(after_word) == Some(&':'))
  }

  fn skip_spaces(&self, start: usize) -> usize {
    let spaces = self.chars[start..]
      .iter()
      .take_while(|&&char| char == ' ')
      .count();
    start + spaces
  }

  fn word_at(&self, start: usize) -> String {
    self.chars[start..]
      .iter()
      .take_while(|char| char.is_ascii_alphanumeric() || **char == '-')
      .collect()
  }

  fn expect(
    &self,
    index: usize,
    expected: Expected,
  ) -> Result<char, AsciiBoardError> {
    // Editors strip trailing spaces, so a short line is padded with them.
    let char = self.chars.get(index).copied().unwrap_or(' ');
    if !expected.accepts(char) {
      return Err(self.unexpected(index, expected));
    }
    Ok(char)
  }

  fn expect_end(&self, index: usize) -> Result<(), AsciiBoardError> {
    if self.chars.len() > index {
      return Err(self.unexpected(index, Expected::EndOfLine));
    }
    Ok(())
  }

  fn expect_hex_digit(&self, index: usize) -> Result<usize, AsciiBoardError> {
    self
      .expect(index, Expected::HexDigit)?
      .to_digit(16)
      .map(|digit| digit as usize)
      .ok_or_else(|| self.unexpected(index, Expected::HexDigit))
  }

  fn expect_wall(
    &self,
    index: usize,
    wall: char,
    is_border: bool,
  ) -> Result<bool, AsciiBoardError> {
    let expected = if is_border {
      Expected::Char(wall)
    } else {
      Expected::Either(wall, ' ')
    };
    Ok(self.expect(index, expected)? == wall)
  }

  fn expect_wall_segment(
    &self,
    index: usize,
    is_border: bool,
  ) -> Result<bool, AsciiBoardError> {
    let is_wall = self.expect_wall(index, '-', is_border)?;
    let rest = Expected::Char(if is_wall { '-' } else { ' ' });
    self.expect(index + 1, rest)?;
    self.expect(index + 2, rest)?;
    Ok(is_wall)
  }

  fn expect_square(
    &self,
    index: usize,
  ) -> Result<Vec<Marker>, AsciiBoardError> {
    let is_goal = self.expect(index, Expected::Either('[', ' '))? == '[';
    let actor = self.expect(index + 1, Expected::ActorOrSpace)?.to_digit(10);
    let right = if is_goal { ']' } else { ' ' };
    self.expect(index + 2, Expected::Char(right))?;
    Ok(
      actor
        .map(|actor| Marker::Actor(actor as u8))
        .into_iter()
        .chain(is_goal.then_some(Marker::Goal))
        .collect(),
    )
  }

  fn unexpected(&self, index: usize, expected: Expected) -> AsciiBoardError {
    let found = self
      .chars
      .get(index)
      .map_or(Found::EndOfLine, |&char| Found::Char(char));
    self.error(index, AsciiBoardErrorKind::Expected { expected, found })
  }

  fn error(&self, index: usize, kind: AsciiBoardErrorKind) -> AsciiBoardError {
    AsciiBoardError {
      line: self.number,
      column: index + 1,
      kind,
    }
  }
}

impl Expected {
  fn accepts(self, char: char) -> bool {
    match self {
      Self::Char(expected) => expected.eq_ignore_ascii_case(&char),
      Self::Either(a, b) => char == a || char == b,
      Self::ActorOrSpace => matches!(char, '0'..='3' | ' '),
      Self::HexDigit => char.is_ascii_hexdigit(),
      Self::FieldName => char.is_ascii_alphabetic(),
      Self::EndOfLine | Self::EndOfGrid => false,
    }
  }
}

impl fmt::Display for Expected {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    match self {
      Self::Char(char) => write!(f, "{char:?}"),
      Self::Either(a, b) => write!(f, "{a:?} or {b:?}"),
      Self::ActorOrSpace => f.write_str("an actor from 0 to 3 or ' '"),
      Self::HexDigit => f.write_str("a hex digit"),
      Self::FieldName => f.write_str("a field name"),
      Self::EndOfLine => f.write_str("the end of the line"),
      Self::EndOfGrid => f.write_str("the end of the grid"),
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

impl fmt::Display for Marker {
  fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
    match self {
      Self::Actor(actor) => write!(f, "actor-{actor}"),
      Self::Goal => f.write_str("goal"),
    }
  }
}

fn is_border(line: usize) -> bool {
  line == 0 || line == BOARD_SIZE
}

fn hex_digit(value: usize) -> char {
  char::from(b"0123456789abcdef"[value])
}

fn trim_blank_lines(lines: &[Line]) -> &[Line] {
  let start = lines.iter().position(|line| !line.is_blank());
  let end = lines.iter().rposition(|line| !line.is_blank());
  match (start, end) {
    (Some(start), Some(end)) => &lines[start..=end],
    _ => &[],
  }
}

fn find_square(markers: &[(Marker, Square)], marker: Marker) -> Option<Square> {
  markers
    .iter()
    .find(|(placed, _)| *placed == marker)
    .map(|&(_, square)| square)
}

fn error_at_start(kind: AsciiBoardErrorKind) -> AsciiBoardError {
  AsciiBoardError {
    line: 1,
    column: 1,
    kind,
  }
}

#[cfg(test)]
mod test {
  use super::*;
  use crate::board_generators::ClassicBoardGenerator;
  use crate::mechanics::B64EncodedCompressedPosition;
  use crate::mechanics::CompressedPosition;
  use crate::mechanics::PositionGenerator;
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
      .map(Position::from)
      .map_err(|error| error.to_string())
  }

  #[test]
  fn display_full_board() {
    let board = AsciiBoard::try_from(full_board_position()).unwrap();
    assert_eq!(board.to_string(), FULL_BOARD.trim_end());
  }

  #[rstest]
  #[case::full(FULL_BOARD, full_board_position())]
  #[case::corner_unlabeled(
    indoc! {"
      +---+---+---+---+
      | 0     |
      +   +   +   +---+
      |           |
      +---+   +   +   +
      |     1
      +   +   +   +   +
      |        [ ]
      +   +   +   +   +
      actor-2: 88
      actor-3: 99
    "},
    position(&[0x01, 0x12], &[0x03, 0x10], [0x00, 0x21, 0x88, 0x99], 0x32),
  )]
  #[case::interior_labeled(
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
  #[case::fields_in_any_order_with_spaces(
    "+---+\n|\n+   +\n\n  goal :  4A  \nactor-3:33\n\nactor-0: 30\nactor-2: 32\nactor-1: 31\n",
    position(&[], &[], [0x30, 0x31, 0x32, 0x33], 0x4a),
  )]
  #[case::blank_lines_and_carriage_returns(
    "\r\n  \r\n+---+---+\r\n| 0   1\r\n+   +   +\r\n| 2  [3]\r\n+   +   +\r\n\r\n",
    position(&[], &[], [0x00, 0x01, 0x10, 0x11], 0x11),
  )]
  fn parses(#[case] drawing: &str, #[case] expected: Position) {
    assert_eq!(parse(drawing), Ok(expected));
  }

  #[rstest]
  #[case::empty("\n  \n", "line 1, column 1: no drawing")]
  #[case::only_fields("goal: 00", "line 1, column 1: no drawing")]
  #[case::tab(
    "+---+\n|\t0\n+   +",
    "line 2, column 2: expected '[' or ' ', found '\\t'"
  )]
  #[case::non_ascii(
    "+---+\n│ 0\n+   +",
    "line 2, column 1: expected '|', found '│'"
  )]
  #[case::indented(
    "  +---+\n  |\n  +   +",
    "line 1, column 1: expected '+', found ' '"
  )]
  #[case::grid_point(
    "+---+---+\n|\n+   -   +",
    "line 3, column 5: expected '+', found '-'"
  )]
  #[case::partial_wall_segment(
    "+---+\n|\n+-- +",
    "line 3, column 4: expected '-', found ' '"
  )]
  #[case::vertical_wall(
    "+---+---+\n|   +\n+   +   +",
    "line 2, column 5: expected '|' or ' ', found '+'"
  )]
  #[case::open_top_border(
    "+---+   +\n|\n+   +   +",
    "line 1, column 6: expected '-', found ' '"
  )]
  #[case::open_right_border(
    "    f\n  +---+\n0\n  +   +",
    "line 3, column 7: expected '|', found the end of the line"
  )]
  #[case::bad_actor(
    "+---+\n| 4\n+   +",
    "line 2, column 3: expected an actor from 0 to 3 or ' ', found '4'"
  )]
  #[case::unclosed_goal(
    "+---+\n|[0\n+   +",
    "line 2, column 4: expected ']', found the end of the line"
  )]
  #[case::unopened_goal(
    "+---+\n| 0]\n+   +",
    "line 2, column 4: expected ' ', found ']'"
  )]
  #[case::column_label_not_hex(
    "    g\n  +---+\n0 |\n  +   +",
    "line 1, column 5: expected a hex digit, found 'g'"
  )]
  #[case::column_labels_not_contiguous(
    "    4   6\n  +---+---+\n0\n  +   +   +",
    "line 1, column 9: expected '5', found '6'"
  )]
  #[case::column_labels_off_the_board(
    "    f   0\n  +---+---+\n0\n  +   +   +",
    "line 1, column 9: expected the end of the line, found '0'"
  )]
  #[case::row_labels_not_contiguous(
    "    4\n  +   +\n4\n  +   +\n6\n  +   +",
    "line 5, column 1: expected '5', found '6'"
  )]
  #[case::missing_row_labels(
    "    0\n  +---+\n  |\n  +   +",
    "line 3, column 1: expected a hex digit, found ' '"
  )]
  #[case::missing_column_labels(
    "+---+\n0 |\n  +   +",
    "line 2, column 1: expected '|', found '0'"
  )]
  #[case::rows_off_the_board(
    "    4\n  +   +\nf\n  +---+\n0\n  +   +",
    "line 5, column 1: expected the end of the grid, found '0'"
  )]
  #[case::long_line(
    "+---+\n|    0\n+   +",
    "line 2, column 6: expected the end of the line, found '0'"
  )]
  #[case::too_many_columns(
    &format!("+{}\n|\n+", "---+".repeat(17)),
    "line 1, column 66: expected the end of the line, found '-'"
  )]
  #[case::no_square_lines(
    "+---+",
    "line 2, column 1: expected '|', found the end of the grid"
  )]
  #[case::no_square_lines_labeled(
    "    0\n  +---+",
    "line 3, column 1: expected a hex digit, found the end of the grid"
  )]
  #[case::missing_last_wall_line(
    "    0\n  +---+\n0 |",
    "line 4, column 3: expected '+', found the end of the grid"
  )]
  #[case::drawn_twice(
    "+---+---+\n| 0   0\n+   +   +",
    "line 2, column 7: actor-0 is placed more than once"
  )]
  #[case::field_twice(
    "+---+\n|\n+   +\ngoal: 22\ngoal: 33",
    "line 5, column 1: goal is placed more than once"
  )]
  #[case::drawn_and_field(
    "+---+\n| 0\n+   +\nactor-0: 22",
    "line 4, column 1: actor-0 is placed more than once"
  )]
  #[case::shared_square(
    "+---+\n|\n+   +\nactor-0: 22\nactor-2: 22",
    "line 5, column 10: actors 0 and 2 share a square"
  )]
  #[case::unknown_field(
    "+---+\n|\n+   +\n  e: 12",
    "line 4, column 3: unknown field `e`"
  )]
  #[case::field_without_colon(
    "+---+\n|\n+   +\ngoal 12",
    "line 4, column 6: expected ':', found '1'"
  )]
  #[case::grid_after_fields(
    "+---+\n|\n+   +\ngoal: 12\n+---+",
    "line 5, column 1: expected a field name, found '+'"
  )]
  #[case::bad_square(
    "+---+\n|\n+   +\ngoal: 123",
    "line 4, column 7: expected a square as two hex digits"
  )]
  #[case::missing_square(
    "+---+\n|\n+   +\ngoal:",
    "line 4, column 6: expected a square as two hex digits"
  )]
  #[case::field_inside_grid(
    "+---+\n|\n+   +\ngoal: 00",
    "line 4, column 7: goal must be drawn, because its square is inside the grid"
  )]
  #[case::missing_actor(
    "+---+\n|[0]\n+   +\nactor-2: 22",
    "line 1, column 1: actor-1 is neither drawn nor given as a field"
  )]
  #[case::missing_goal(
    "+---+---+\n| 0   1\n+   +   +\n| 2   3\n+   +   +",
    "line 1, column 1: goal is neither drawn nor given as a field"
  )]
  fn rejects(#[case] drawing: &str, #[case] expected: &str) {
    assert_eq!(parse(drawing), Err(expected.to_owned()));
  }

  #[test]
  fn rejects_position_with_shared_square() {
    let position = position(&[], &[], [0x00, 0x11, 0x22, 0x11], 0x11);
    assert_eq!(AsciiBoard::try_from(position), Err(SharedSquareError(1, 3)));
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
    let positions = samples.chain(generated.take(100)).collect_vec();

    let parsed = positions
      .iter()
      .map(|&position| {
        parse(&AsciiBoard::try_from(position).unwrap().to_string()).unwrap()
      })
      .collect_vec();
    assert_eq!(parsed, positions);
  }
}
