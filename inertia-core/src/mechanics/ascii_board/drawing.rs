use itertools::Itertools;

use super::error::AsciiBoardError;
use super::error::AsciiBoardErrorKind;
use super::error::Expected;
use super::error::Found;
use super::error::Location;

const SQUARE_WIDTH: usize = 4;
const LABEL_WIDTH: usize = 2;
const FIRST_COL_LABEL: usize = 4;

type Edges = Vec<Located<Edge>>;

/// What a text shows, without checking that it makes sense as a board.
pub struct Drawing {
  pub grid: Option<Grid>,
  pub fields: Vec<Field>,
}

pub struct Grid {
  pub col_labels: Vec<Located<Label>>,
  pub top_edges: Edges,
  pub rows: Vec<Row>,
}

pub struct Row {
  pub label: Located<Label>,
  /// One more than there are squares.
  pub side_edges: Edges,
  pub squares: Vec<Located<DrawnSquare>>,
  pub bottom_edges: Edges,
}

/// The index of a row or a column.
pub struct Label(pub usize);

#[derive(Copy, Clone, PartialEq, Eq)]
pub enum Edge {
  Wall,
  Open,
}

pub struct DrawnSquare {
  pub actor: Option<u8>,
  pub is_goal: bool,
}

pub struct Field {
  pub key: Located<FieldKey>,
  pub value: Located<FieldValue>,
}

pub struct FieldKey(pub String);

pub struct FieldValue(pub String);

pub struct Located<T> {
  pub value: T,
  pub location: Location,
}

impl Drawing {
  pub fn parse(input: &str) -> Result<Self, AsciiBoardError> {
    if input.chars().all(|char| matches!(char, ' ' | '\n')) {
      return Err(Location::START.error(AsciiBoardErrorKind::Empty));
    }
    let lines = parse_lines(input)?;
    let fields_start =
      lines.iter().position(Line::is_field).unwrap_or(lines.len());
    let (grid_lines, field_lines) = lines.split_at(fields_start);
    Ok(Self {
      grid: grid_lines
        .split_first()
        .map(|(header, lines)| parse_grid(header, lines))
        .transpose()?,
      fields: field_lines.iter().map(Line::expect_field).try_collect()?,
    })
  }
}

/// Removes the indentation and the optional newlines around the drawing.
fn parse_lines(input: &str) -> Result<Vec<Line>, AsciiBoardError> {
  let lines = (1..)
    .zip(input.split('\n'))
    .map(|(number, text)| Line::new(number, text))
    .collect_vec();
  let lines = match lines.as_slice() {
    [first, rest @ ..] if first.chars.is_empty() => rest,
    lines => lines,
  };
  let lines = match lines {
    [rest @ .., last] if last.skip_spaces(0) == last.chars.len() => rest,
    lines => lines,
  };
  let indent = lines.first().map_or(0, Line::drawing_indent);
  lines.iter().map(|line| line.dedent(indent)).collect()
}

fn parse_grid(header: &Line, lines: &[Line]) -> Result<Grid, AsciiBoardError> {
  let col_labels = parse_col_labels(header)?;
  let layout = Layout {
    width: col_labels.len(),
    end_of_grid: Location {
      line: header.number + lines.len() + 1,
      ..header.location(LABEL_WIDTH)
    },
  };
  let (top_edges, rows) = layout.parse_rows(lines)?;
  Ok(Grid {
    col_labels,
    top_edges,
    rows,
  })
}

fn parse_col_labels(
  header: &Line,
) -> Result<Vec<Located<Label>>, AsciiBoardError> {
  let width = header
    .chars
    .len()
    .saturating_sub(FIRST_COL_LABEL)
    .div_ceil(SQUARE_WIDTH)
    .max(1);
  let end = FIRST_COL_LABEL + (width - 1) * SQUARE_WIDTH + 1;
  let is_label = |index: usize| {
    index >= FIRST_COL_LABEL
      && (index - FIRST_COL_LABEL).is_multiple_of(SQUARE_WIDTH)
  };
  let labels = (0..end)
    .map(|index| {
      if is_label(index) {
        return header.expect_label(index).map(Some);
      }
      header.expect(index, Expected::Char(' ')).map(|_| None)
    })
    .flatten_ok()
    .try_collect()?;
  header.expect_end(end)?;
  Ok(labels)
}

/// Where the squares of a grid are in the text.
struct Layout {
  width: usize,
  end_of_grid: Location,
}

impl Layout {
  fn parse_rows(
    &self,
    lines: &[Line],
  ) -> Result<(Edges, Vec<Row>), AsciiBoardError> {
    let (top, lines) = lines
      .split_first()
      .ok_or_else(|| self.missing_line(Expected::Char('+')))?;
    let top_edges = self.parse_edge_row(top)?;
    if lines.is_empty() {
      return Err(self.missing_line(Expected::Either('|', ' ')));
    }
    let rows = lines
      .chunks(2)
      .map(|lines| {
        let label = lines[0].expect_label(0)?;
        let (side_edges, squares) = self.parse_square_row(&lines[0])?;
        let bottom = lines
          .get(1)
          .ok_or_else(|| self.missing_line(Expected::Char('+')))?;
        Ok(Row {
          label,
          side_edges,
          squares,
          bottom_edges: self.parse_edge_row(bottom)?,
        })
      })
      .try_collect()?;
    Ok((top_edges, rows))
  }

  fn parse_edge_row(&self, line: &Line) -> Result<Edges, AsciiBoardError> {
    line.expect(0, Expected::Char(' '))?;
    line.expect(1, Expected::Char(' '))?;
    let edges = self
      .square_starts()
      .map(|index| {
        line.expect(index, Expected::Char('+'))?;
        line.expect_horizontal_edge(index + 1)
      })
      .try_collect()?;
    line.expect(self.end(), Expected::Char('+'))?;
    line.expect_end(self.end() + 1)?;
    Ok(edges)
  }

  fn parse_square_row(
    &self,
    line: &Line,
  ) -> Result<(Edges, Vec<Located<DrawnSquare>>), AsciiBoardError> {
    line.expect(1, Expected::Char(' '))?;
    let (edges, squares): (Vec<_>, Vec<_>) = self
      .square_starts()
      .map(|index| {
        let edge = line.expect_edge(index, '|')?;
        Ok((edge, line.expect_square(index + 1)?))
      })
      .process_results(|squares| squares.unzip())?;
    let last_edge = line.expect_edge(self.end(), '|')?;
    line.expect_end(line.skip_spaces(self.end() + 1))?;
    Ok((edges.into_iter().chain([last_edge]).collect(), squares))
  }

  fn square_starts(&self) -> impl Iterator<Item = usize> {
    (LABEL_WIDTH..).step_by(SQUARE_WIDTH).take(self.width)
  }

  fn end(&self) -> usize {
    LABEL_WIDTH + self.width * SQUARE_WIDTH
  }

  fn missing_line(&self, expected: Expected) -> AsciiBoardError {
    self.end_of_grid.error(AsciiBoardErrorKind::Expected {
      expected,
      found: Found::EndOfGrid,
    })
  }
}

struct Line {
  number: usize,
  indent: usize,
  /// The text after the indentation.
  chars: Vec<char>,
}

impl Line {
  fn new(number: usize, text: &str) -> Self {
    Self {
      number,
      indent: 0,
      chars: text.chars().collect(),
    }
  }

  /// The indentation of a drawing that starts with this line.
  fn drawing_indent(&self) -> usize {
    let spaces = self.skip_spaces(0);
    if self.is_field_at(spaces) {
      return spaces;
    }
    spaces.saturating_sub(FIRST_COL_LABEL)
  }

  fn dedent(&self, indent: usize) -> Result<Self, AsciiBoardError> {
    for index in 0..indent {
      self.expect(index, Expected::Char(' '))?;
    }
    Ok(Self {
      number: self.number,
      indent,
      chars: self.chars.iter().skip(indent).copied().collect(),
    })
  }

  fn is_field(&self) -> bool {
    self.is_field_at(0)
  }

  /// Column labels and row labels are single letters, so a field starts with a
  /// longer word or has a colon after its first letter.
  fn is_field_at(&self, index: usize) -> bool {
    let is_letter = |char: &char| char.is_ascii_alphabetic();
    let continues_key =
      |char: &char| char.is_ascii_alphanumeric() || matches!(char, '-' | ':');
    self.chars.get(index).is_some_and(is_letter)
      && self.chars.get(index + 1).is_some_and(continues_key)
  }

  fn skip_spaces(&self, start: usize) -> usize {
    let spaces = self
      .chars
      .iter()
      .skip(start)
      .take_while(|&&char| char == ' ')
      .count();
    start + spaces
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

  fn expect_label(
    &self,
    index: usize,
  ) -> Result<Located<Label>, AsciiBoardError> {
    self
      .expect(index, Expected::HexDigit)?
      .to_digit(16)
      .map(|digit| self.located(index, Label(digit as usize)))
      .ok_or_else(|| self.unexpected(index, Expected::HexDigit))
  }

  fn expect_edge(
    &self,
    index: usize,
    wall: char,
  ) -> Result<Located<Edge>, AsciiBoardError> {
    let char = self.expect(index, Expected::Either(wall, ' '))?;
    let edge = if char == wall { Edge::Wall } else { Edge::Open };
    Ok(self.located(index, edge))
  }

  fn expect_horizontal_edge(
    &self,
    index: usize,
  ) -> Result<Located<Edge>, AsciiBoardError> {
    let edge = self.expect_edge(index, '-')?;
    let rest = Expected::Char(match edge.value {
      Edge::Wall => '-',
      Edge::Open => ' ',
    });
    self.expect(index + 1, rest)?;
    self.expect(index + 2, rest)?;
    Ok(edge)
  }

  fn expect_square(
    &self,
    index: usize,
  ) -> Result<Located<DrawnSquare>, AsciiBoardError> {
    let is_goal = self.expect(index, Expected::Either('[', ' '))? == '[';
    let actor = self
      .expect(index + 1, Expected::ActorOrSpace)?
      .to_digit(10)
      .map(|actor| actor as u8);
    let right = if is_goal { ']' } else { ' ' };
    self.expect(index + 2, Expected::Char(right))?;
    Ok(self.located(index + 1, DrawnSquare { actor, is_goal }))
  }

  fn expect_field(&self) -> Result<Field, AsciiBoardError> {
    self.expect(0, Expected::FieldName)?;
    let key: String = self
      .chars
      .iter()
      .take_while(|char| matches!(char, 'a'..='z' | '0'..='9' | '-'))
      .collect();
    let colon = key.len();
    self.expect(colon, Expected::Char(':'))?;
    self.expect(colon + 1, Expected::Char(' '))?;
    Ok(Field {
      key: self.located(0, FieldKey(key)),
      value: self.expect_value(colon + 2)?,
    })
  }

  /// Expects words with one space between them, up to the end of the line.
  fn expect_value(
    &self,
    start: usize,
  ) -> Result<Located<FieldValue>, AsciiBoardError> {
    let is_word = |index: usize| {
      let char = self.chars.get(index);
      char.is_some_and(|&char| Expected::FieldValue.accepts(char))
    };
    let is_separator = |index: usize| {
      self.chars.get(index) == Some(&' ')
        && is_word(index - 1)
        && is_word(index + 1)
    };
    let value: String = (start..)
      .take_while(|&index| is_word(index) || is_separator(index))
      .map(|index| self.chars[index])
      .collect();
    let end = start + value.len();
    if value.is_empty() || end < self.chars.len() {
      return Err(self.unexpected(end, Expected::FieldValue));
    }
    Ok(self.located(start, FieldValue(value)))
  }

  fn located<T>(&self, index: usize, value: T) -> Located<T> {
    Located {
      value,
      location: self.location(index),
    }
  }

  fn location(&self, index: usize) -> Location {
    Location {
      line: self.number,
      column: self.indent + index + 1,
    }
  }

  fn unexpected(&self, index: usize, expected: Expected) -> AsciiBoardError {
    let found = self
      .chars
      .get(index)
      .map_or(Found::EndOfLine, |&char| Found::Char(char));
    self
      .location(index)
      .error(AsciiBoardErrorKind::Expected { expected, found })
  }
}
