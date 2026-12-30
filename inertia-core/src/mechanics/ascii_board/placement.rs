use itertools::Itertools;

use super::error::AsciiBoardError;
use super::error::Location;
use super::error::Problem;
use super::grid::Grid;
use super::marker::Marker;
use super::text::Text;
use crate::mechanics::ActorSquares;
use crate::mechanics::Square;

struct PlacedMarker {
  marker: Marker,
  square: Square,
  location: Location,
}

/// Finds the squares of the actors and the goal in the grid and the fields.
pub fn read_markers(
  grid: &Grid,
  text: &Text,
) -> Result<(ActorSquares, Square), AsciiBoardError> {
  let drawn = drawn_markers(grid, text);
  let fields: Vec<_> = text
    .fields()
    .map(|(line, field)| read_field(line, field, grid, &drawn))
    .try_collect()?;
  let placed = drawn.into_iter().chain(fields).collect_vec();

  let duplicate = placed.iter().duplicates_by(|placed| placed.marker).next();
  if let Some(PlacedMarker {
    marker, location, ..
  }) = duplicate
  {
    return Err(location.error(Problem::PlacedTwice(*marker)));
  }

  let square_of = |marker| {
    placed
      .iter()
      .find(|placed| placed.marker == marker)
      .map(|placed| placed.square)
      .ok_or(AsciiBoardError::Missing(marker))
  };
  let actor_squares = ActorSquares([
    square_of(Marker::Actor(0))?,
    square_of(Marker::Actor(1))?,
    square_of(Marker::Actor(2))?,
    square_of(Marker::Actor(3))?,
  ]);
  Ok((actor_squares, square_of(Marker::Goal)?))
}

fn drawn_markers(grid: &Grid, text: &Text) -> Vec<PlacedMarker> {
  grid
    .squares()
    .flat_map(|square| {
      let drawn_square = grid.read_square(text, square);
      let actor = drawn_square.actor.map(Marker::Actor);
      let goal = drawn_square.is_goal.then_some(Marker::Goal);
      let location = grid.center_of(square);
      actor
        .into_iter()
        .chain(goal)
        .map(move |marker| PlacedMarker {
          marker,
          square,
          location,
        })
    })
    .collect()
}

fn read_field(
  line: usize,
  field: &str,
  grid: &Grid,
  drawn: &[PlacedMarker],
) -> Result<PlacedMarker, AsciiBoardError> {
  let start_of = |rest: &str| Location {
    line,
    column: field.len() - rest.trim_start_matches(' ').len(),
  };
  let key_location = start_of(field);
  let (key, value) = field
    .split_once(':')
    .ok_or_else(|| key_location.error(Problem::BadField))?;
  let value_location = start_of(value);

  let key = key.trim_matches(' ');
  let marker = Marker::ALL
    .into_iter()
    .find(|marker| marker.to_string() == key)
    .ok_or_else(|| key_location.error(Problem::UnknownField(key.to_owned())))?;
  let square = parse_square(value.trim_matches(' '))
    .ok_or_else(|| value_location.error(Problem::BadSquare))?;

  // A square only has room to draw one actor, so fields place the others.
  let shares_drawn_square = marker != Marker::Goal
    && drawn
      .iter()
      .any(|placed| placed.square == square && placed.marker != Marker::Goal);
  if grid.contains(square) && !shares_drawn_square {
    return Err(value_location.error(Problem::FieldInsideGrid(marker)));
  }
  Ok(PlacedMarker {
    marker,
    square,
    location: key_location,
  })
}

fn parse_square(value: &str) -> Option<Square> {
  let (row, col) = value.chars().collect_tuple()?;
  let (row, col) = (row.to_digit(16)?, col.to_digit(16)?);
  Some(Square::from_row_col(row as usize, col as usize))
}
