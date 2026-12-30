use itertools::Itertools;

use super::error::AsciiBoardError;
use super::error::AsciiBoardErrorKind;
use super::error::Expected;
use super::error::Found;
use super::error::Location;

const SQUARE_WIDTH: usize = 4;
const LABEL_WIDTH: usize = 2;

type Walls = Vec<Located<bool>>;

/// What a text shows, without checking that it makes sense as a board.
pub struct Drawing {
  pub labels: Option<Labels>,
  pub top_walls: Walls,
  pub rows: Vec<Row>,
  pub fields: Vec<Field>,
}

pub struct Labels {
  pub cols: Vec<Located<usize>>,
  pub rows: Vec<Located<usize>>,
}

pub struct Row {
  /// One more than there are squares.
  pub side_walls: Walls,
  pub squares: Vec<Located<DrawnSquare>>,
  pub bottom_walls: Walls,
}

pub struct DrawnSquare {
  pub actor: Option<u8>,
  pub is_goal: bool,
}

pub struct Field {
  pub key: Located<String>,
  pub value: Located<String>,
}

pub struct Located<T> {
  pub value: T,
  pub location: Location,
}

impl Drawing {
  pub fn parse(input: &str) -> Result<Self, AsciiBoardError> {
    let lines = (1..)
      .zip(input.split('\n'))
      .map(|(number, text)| Line::new(number, text))
      .collect_vec();
    let fields_start =
      lines.iter().position(Line::is_field).unwrap_or(lines.len());
    let (grid_lines, field_lines) = lines.split_at(fields_start);
    let grid_lines = trim_blank_lines(grid_lines);

    let (Some(first), Some(last)) = (grid_lines.first(), grid_lines.last())
    else {
      return Err(Location::START.error(AsciiBoardErrorKind::Empty));
    };
    let end_line = last.number + 1;

    if first.first_visible_char() == Some('+') {
      let layout = Layout {
        start: 0,
        width: (first.trimmed_len() - 1).div_ceil(SQUARE_WIDTH).max(1),
        end_line,
      };
      let (top_walls, rows) = layout.parse_grid(grid_lines)?;
      return Ok(Self {
        labels: None,
        top_walls,
        rows,
        fields: parse_fields(field_lines)?,
      });
    }

    let cols = parse_col_labels(first)?;
    let layout = Layout {
      start: LABEL_WIDTH,
      width: cols.len(),
      end_line,
    };
    let lines = &grid_lines[1..];
    let rows = layout.parse_row_labels(lines)?;
    let (top_walls, grid_rows) = layout.parse_grid(lines)?;
    Ok(Self {
      labels: Some(Labels { cols, rows }),
      top_walls,
      rows: grid_rows,
      fields: parse_fields(field_lines)?,
    })
  }
}

fn parse_col_labels(
  header: &Line,
) -> Result<Vec<Located<usize>>, AsciiBoardError> {
  let first_label = LABEL_WIDTH + SQUARE_WIDTH / 2;
  let end = header.trimmed_len().max(first_label + 1);
  let is_label = |index: usize| {
    index >= first_label && (index - first_label).is_multiple_of(SQUARE_WIDTH)
  };
  (0..end)
    .map(|index| {
      if is_label(index) {
        return header.expect_hex_digit(index).map(Some);
      }
      header.expect(index, Expected::Char(' ')).map(|_| None)
    })
    .flatten_ok()
    .collect()
}

fn parse_fields(lines: &[Line]) -> Result<Vec<Field>, AsciiBoardError> {
  lines
    .iter()
    .filter(|line| !line.is_blank())
    .map(Line::expect_field)
    .collect()
}

/// Where the squares of a grid are in the text.
struct Layout {
  start: usize,
  width: usize,
  end_line: usize,
}

impl Layout {
  fn parse_row_labels(
    &self,
    lines: &[Line],
  ) -> Result<Vec<Located<usize>>, AsciiBoardError> {
    lines
      .iter()
      .enumerate()
      .map(|(index, line)| {
        let is_wall_line = index % 2 == 0;
        let label = if is_wall_line {
          line.expect(0, Expected::Char(' ')).map(|_| None)
        } else {
          line.expect_hex_digit(0).map(Some)
        }?;
        line.expect(1, Expected::Char(' '))?;
        Ok(label)
      })
      .flatten_ok()
      .collect()
  }

  fn parse_grid(
    &self,
    lines: &[Line],
  ) -> Result<(Walls, Vec<Row>), AsciiBoardError> {
    let (top, lines) = lines
      .split_first()
      .ok_or_else(|| self.missing_line(Expected::Char('+')))?;
    let top_walls = self.parse_wall_line(top)?;
    if lines.is_empty() {
      return Err(self.missing_line(Expected::Either('|', ' ')));
    }
    let rows = lines
      .chunks(2)
      .map(|lines| {
        let (side_walls, squares) = self.parse_square_line(&lines[0])?;
        let bottom = lines
          .get(1)
          .ok_or_else(|| self.missing_line(Expected::Char('+')))?;
        Ok(Row {
          side_walls,
          squares,
          bottom_walls: self.parse_wall_line(bottom)?,
        })
      })
      .try_collect()?;
    Ok((top_walls, rows))
  }

  fn parse_wall_line(&self, line: &Line) -> Result<Walls, AsciiBoardError> {
    let walls = self
      .square_starts()
      .map(|index| {
        line.expect(index, Expected::Char('+'))?;
        line.expect_wall_segment(index + 1)
      })
      .try_collect()?;
    line.expect(self.end(), Expected::Char('+'))?;
    line.expect_end(self.end() + 1)?;
    Ok(walls)
  }

  fn parse_square_line(
    &self,
    line: &Line,
  ) -> Result<(Walls, Vec<Located<DrawnSquare>>), AsciiBoardError> {
    let (walls, squares): (Vec<_>, Vec<_>) = self
      .square_starts()
      .map(|index| {
        let wall = line.expect_wall(index, '|')?;
        Ok((wall, line.expect_square(index + 1)?))
      })
      .process_results(|squares| squares.unzip())?;
    let last_wall = line.expect_wall(self.end(), '|')?;
    line.expect_end(self.end() + 1)?;
    Ok((walls.into_iter().chain([last_wall]).collect(), squares))
  }

  fn square_starts(&self) -> impl Iterator<Item = usize> {
    (self.start..).step_by(SQUARE_WIDTH).take(self.width)
  }

  fn end(&self) -> usize {
    self.start + self.width * SQUARE_WIDTH
  }

  fn missing_line(&self, expected: Expected) -> AsciiBoardError {
    let location = Location {
      line: self.end_line,
      column: self.start + 1,
    };
    location.error(AsciiBoardErrorKind::Expected {
      expected,
      found: Found::EndOfGrid,
    })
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

  fn expect_hex_digit(
    &self,
    index: usize,
  ) -> Result<Located<usize>, AsciiBoardError> {
    self
      .expect(index, Expected::HexDigit)?
      .to_digit(16)
      .map(|digit| self.located(index, digit as usize))
      .ok_or_else(|| self.unexpected(index, Expected::HexDigit))
  }

  fn expect_wall(
    &self,
    index: usize,
    wall: char,
  ) -> Result<Located<bool>, AsciiBoardError> {
    let char = self.expect(index, Expected::Either(wall, ' '))?;
    Ok(self.located(index, char == wall))
  }

  fn expect_wall_segment(
    &self,
    index: usize,
  ) -> Result<Located<bool>, AsciiBoardError> {
    let wall = self.expect_wall(index, '-')?;
    let rest = Expected::Char(if wall.value { '-' } else { ' ' });
    self.expect(index + 1, rest)?;
    self.expect(index + 2, rest)?;
    Ok(wall)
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
    let key_start = self.skip_spaces(0);
    self.expect(key_start, Expected::FieldName)?;
    let key = self.word_at(key_start);
    let colon = self.skip_spaces(key_start + key.len());
    self.expect(colon, Expected::Char(':'))?;
    let value_start = self.skip_spaces(colon + 1);
    let value_end = self.trimmed_len().max(value_start);
    let value = self.chars[value_start..value_end].iter().collect();
    Ok(Field {
      key: self.located(key_start, key),
      value: self.located(value_start, value),
    })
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
      column: index + 1,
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

fn trim_blank_lines(lines: &[Line]) -> &[Line] {
  let start = lines.iter().position(|line| !line.is_blank());
  let end = lines.iter().rposition(|line| !line.is_blank());
  match (start, end) {
    (Some(start), Some(end)) => &lines[start..=end],
    _ => &[],
  }
}
