use peg::Parse;
use peg::RuleResult;

use super::error::AsciiBoardError;
use super::error::Location;

/// What a text shows, without checking that it makes sense as a board.
pub struct Drawing {
  pub col_labels: Vec<Located<Label>>,
  pub top_edges: Vec<Located<Edge>>,
  pub rows: Vec<Row>,
  pub fields: Vec<Field>,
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

pub struct Located<T> {
  pub value: T,
  pub location: Location,
}

impl Drawing {
  pub fn parse(input: &str) -> Result<Self, AsciiBoardError> {
    Ok(grammar::drawing(input)?)
  }
}

peg::parser! {
  grammar grammar() for str {
    pub rule drawing() -> Drawing
      = quiet!{"\n"?} spaces:$(quiet!{" "*})
        drawing:indented_drawing(spaces.len())
        ("\n" quiet!{" "*})? { drawing }

    rule indented_drawing(spaces: usize) -> Drawing
      = indent:header_indent(spaces)
        col_labels:(located(<label()>) ++ "   ")
        newline(indent)
        top_edges:edge_row(col_labels.len())
        rows:row(indent, col_labels.len())+
        fields:(newline(indent) fields:fields(indent) { fields })?
        {
          let fields = fields.unwrap_or_default();
          Drawing { col_labels, top_edges, rows, fields }
        }
      / fields:fields(spaces)
        {
          Drawing { col_labels: vec![], top_edges: vec![], rows: vec![], fields }
        }

    /// The spaces before the column labels, apart from the four that every
    /// drawing has there.
    rule header_indent(spaces: usize) -> usize
      = {? spaces.checked_sub(4).ok_or("four spaces before the column labels") }

    rule newline(indent: usize) = "\n" " "*<{indent}>

    rule label() -> Label
      = digit:$(quiet!{['0'..='9' | 'a'..='f']})
        {? usize::from_str_radix(digit, 16).map(Label).or(Err("a label")) }
      / expected!("a label from 0 to f")

    rule edge_row(width: usize) -> Vec<Located<Edge>>
      = "  " edges:("+" edge:located(<top_edge()>) { edge })*<{width}> "+"
        { edges }

    rule top_edge() -> Edge
      = "---" { Edge::Wall }
      / "   " { Edge::Open }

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
      = "[" location:location() actor:actor() "]"
        { Located { value: DrawnSquare { actor, is_goal: true }, location } }
      / space() location:location() actor:actor() space()
        { Located { value: DrawnSquare { actor, is_goal: false }, location } }

    rule actor() -> Option<u8>
      = digit:quiet!{['0'..='3']} { digit.to_digit(4).map(|actor| actor as u8) }
      / space() { None }
      / expected!("an actor from 0 to 3")

    /// Editors strip trailing spaces, so the end of a line also counts as one.
    rule space() = " " / &"\n"

    rule fields(indent: usize) -> Vec<Field>
      = field() ++ newline(indent)

    rule field() -> Field
      = key:located(<key()>) ": " value:located(<value()>)
        { Field { key, value } }

    rule key() -> FieldKey
      = key:$(quiet!{['a'..='z'] ['a'..='z' | '0'..='9' | '-']*})
        { FieldKey(key.to_owned()) }
      / expected!("a field name")

    rule value() -> FieldValue
      = value:$(word() ++ " ") { FieldValue(value.to_owned()) }

    rule word()
      = quiet!{['0'..='9' | 'a'..='z']+}
      / expected!("lowercase letters or digits")

    rule located<T>(value: rule<T>) -> Located<T>
      = location:location() value:value() { Located { value, location } }

    rule location() -> Location
      = #{|input, offset| {
          RuleResult::Matched(offset, input.position_repr(offset).into())
        }}
  }
}
