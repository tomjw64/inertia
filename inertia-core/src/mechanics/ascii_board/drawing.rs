use super::error::AsciiBoardErrorKind;
use super::error::Found;

/// What a text shows, without checking that it makes sense as a board.
pub struct Drawing {
  pub grid: Option<Grid>,
  pub fields: Vec<Field>,
}

pub struct Grid {
  pub col_labels: Vec<Located<Label>>,
  pub top_edges: Vec<Located<Edge>>,
  pub rows: Vec<Row>,
}

pub struct Row {
  pub label: Located<Label>,
  /// One more than there are squares.
  pub side_edges: Vec<Located<Edge>>,
  pub squares: Vec<Located<DrawnSquare>>,
  pub bottom_edges: Vec<Located<Edge>>,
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

#[derive(Copy, Clone)]
pub struct Located<T> {
  pub value: T,
  /// The number of bytes before the value in the input.
  pub offset: usize,
}

impl<T> Located<T> {
  pub fn error(
    &self,
    kind: AsciiBoardErrorKind,
  ) -> Located<AsciiBoardErrorKind> {
    Located {
      value: kind,
      offset: self.offset,
    }
  }
}

impl Drawing {
  pub fn parse(input: &str) -> Result<Self, Located<AsciiBoardErrorKind>> {
    if input.chars().all(|char| matches!(char, ' ' | '\n')) {
      return Err(Located {
        value: AsciiBoardErrorKind::Empty,
        offset: 0,
      });
    }
    grammar::drawing(input).map_err(|error| {
      let offset = error.location.offset;
      Located {
        value: AsciiBoardErrorKind::Expected {
          expected: error.expected.tokens().collect(),
          found: Found::at_offset(input, offset),
        },
        offset,
      }
    })
  }
}

peg::parser! {
  grammar grammar() for str {
    pub rule drawing() -> Drawing
      = quiet!{"\n"?} spaces:$(quiet!{" "*})
        drawing:indented_drawing(spaces.len())
        quiet!{("\n" " "* ![_])?} end_of_drawing() { drawing }

    rule end_of_drawing() = ![_] / expected!("the end of the drawing")

    rule indented_drawing(spaces: usize) -> Drawing
      = indent:header_indent(spaces)
        grid:grid(indent)
        fields:(newline(indent) fields:fields(indent) { fields })?
        { Drawing { grid: Some(grid), fields: fields.unwrap_or_default() } }
      / !(label() space()) fields:fields(spaces)
        { Drawing { grid: None, fields } }

    rule grid(indent: usize) -> Grid
      = col_labels:(located(<label()>) ++ col_label_gap())
        newline(indent)
        top_edges:edge_row(col_labels.len())
        rows:row(indent, col_labels.len())+
        { Grid { col_labels, top_edges, rows } }

    rule col_label_gap()
      = quiet!{"   "} / expected!("three spaces before the next column label")

    /// The spaces before the column labels, apart from the four that every
    /// drawing has there.
    rule header_indent(spaces: usize) -> usize
      = {? spaces.checked_sub(4).ok_or("four spaces before the column labels") }

    rule newline(indent: usize) = end_of_line() " "*<{indent}>

    rule end_of_line() = quiet!{"\n"} / expected!("a new line")

    rule label() -> Label
      = digit:$(quiet!{['0'..='9' | 'a'..='f']})
        {? usize::from_str_radix(digit, 16).map(Label).or(Err("a label")) }
      / expected!("a label from 0 to f")

    rule edge_row(width: usize) -> Vec<Located<Edge>>
      = " "*<2> edges:("+" edge:located(<top_edge()>) { edge })*<{width}> "+"
        { edges }

    rule top_edge() -> Edge
      = "-"*<3> { Edge::Wall }
      / " "*<3> { Edge::Open }

    rule row(indent: usize, width: usize) -> Row
      = newline(indent)
        label:located(<label()>) space()
        squares:(edge:located(<side_edge()>) square:square() { (edge, square) })*<{width}>
        last_edge:located(<side_edge()>) quiet!{" "*}
        newline(indent)
        bottom_edges:edge_row(width)
        {
          let (edges, squares): (Vec<_>, Vec<_>) = squares.into_iter().unzip();
          let side_edges = edges.into_iter().chain([last_edge]).collect();
          Row { label, side_edges, squares, bottom_edges }
        }

    rule side_edge() -> Edge
      = "|" { Edge::Wall }
      / space() { Edge::Open }

    rule square() -> Located<DrawnSquare>
      = "[" offset:position!() actor:actor() "]"
        { Located { value: DrawnSquare { actor, is_goal: true }, offset } }
      / space() offset:position!() actor:actor() space()
        { Located { value: DrawnSquare { actor, is_goal: false }, offset } }

    rule actor() -> Option<u8>
      = digit:quiet!{['0'..='3']} { digit.to_digit(4).map(|actor| actor as u8) }
      / space() { None }
      / expected!("an actor from 0 to 3")

    /// Editors strip trailing spaces, so the end of a line also counts as one.
    rule space() = " " / &"\n"

    rule fields(indent: usize) -> Vec<Field>
      = field() ++ newline(indent)

    rule field() -> Field
      = key:located(<key()>) ":" " " value:located(<value()>)
        { Field { key, value } }

    rule key() -> FieldKey
      = key:$(quiet!{['a'..='z'] ['a'..='z' | '0'..='9' | '-']*})
        { FieldKey(key.to_owned()) }
      / expected!("a field name")

    rule value() -> FieldValue
      = value:$(word() ++ " ") { FieldValue(value.to_owned()) }

    rule word()
      = quiet!{['0'..='9' | 'a'..='z']+}
      / expected!("a lowercase letter or digit")

    rule located<T>(value: rule<T>) -> Located<T>
      = offset:position!() value:value() { Located { value, offset } }
  }
}
