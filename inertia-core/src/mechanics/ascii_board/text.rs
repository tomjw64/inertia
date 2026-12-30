use std::ops::Range;

use itertools::Itertools;

use super::error::AsciiBoardError;
use super::error::Location;
use super::error::Problem;

/// The lines of the input without trailing spaces. Editors strip those, so
/// everything past the end of a line reads as a space.
pub struct Text {
  lines: Vec<String>,
  grid_lines: Range<usize>,
}

impl Text {
  pub fn parse(input: &str) -> Result<Self, AsciiBoardError> {
    let lines = input
      .lines()
      .map(|line| line.trim_end_matches(' ').to_owned())
      .collect_vec();
    let first_field = lines.iter().position(|line| line.contains(':'));
    let before_fields = &lines[..first_field.unwrap_or(lines.len())];
    let start = before_fields.iter().position(|line| !line.is_empty());
    let last = before_fields.iter().rposition(|line| !line.is_empty());
    let (Some(start), Some(last)) = (start, last) else {
      return Err(AsciiBoardError::NoGrid);
    };
    Ok(Self {
      lines,
      grid_lines: start..last + 1,
    })
  }

  pub fn grid_lines(&self) -> Range<usize> {
    self.grid_lines.clone()
  }

  pub fn fields(&self) -> impl Iterator<Item = (usize, &str)> {
    let lines = self.lines.iter().map(String::as_str).enumerate();
    lines
      .skip(self.grid_lines.end)
      .filter(|(_, line)| !line.is_empty())
  }

  pub fn line(&self, line: usize) -> &str {
    self.lines.get(line).map_or("", String::as_str)
  }

  pub fn char(&self, line: usize, column: usize) -> char {
    self.line(line).chars().nth(column).unwrap_or(' ')
  }

  pub fn label(&self, location: Location) -> Result<usize, AsciiBoardError> {
    let found = self.char(location.line, location.column);
    found
      .to_digit(16)
      .map(|label| label as usize)
      .ok_or_else(|| location.error(Problem::BadLabel(found)))
  }

  /// Reports the first character that differs from what was expected.
  pub fn expect_line(
    &self,
    line: usize,
    expected: &str,
  ) -> Result<(), AsciiBoardError> {
    for (column, expected) in expected.chars().enumerate() {
      let found = self.char(line, column);
      if !found.eq_ignore_ascii_case(&expected) {
        let problem = Problem::Unexpected { expected, found };
        return Err(Location { line, column }.error(problem));
      }
    }
    let column = expected.chars().count();
    match self.line(line).chars().nth(column) {
      Some(extra) => {
        Err(Location { line, column }.error(Problem::LongLine(extra)))
      }
      None => Ok(()),
    }
  }
}
