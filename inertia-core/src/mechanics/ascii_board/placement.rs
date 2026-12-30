use std::ops::Range;

use itertools::Itertools;

use super::BOARD_SIZE;
use super::drawing::Drawing;
use super::drawing::Field;
use super::drawing::Located;
use super::error::AsciiBoardError;
use super::error::AsciiBoardErrorKind;
use super::error::Location;
use super::error::Marker;
use super::is_border;
use crate::mechanics::ActorSquares;
use crate::mechanics::Position;
use crate::mechanics::Square;
use crate::mechanics::WalledBoard;

struct Placed {
  marker: Marker,
  square: Square,
  location: Location,
}

impl TryFrom<Drawing> for Position {
  type Error = AsciiBoardError;

  fn try_from(drawing: Drawing) -> Result<Self, Self::Error> {
    let area = Area::of(&drawing)?;
    let walled_board = place_walls(&drawing, &area)?;
    let markers = place_markers(&drawing, &area)?;
    let square_of = |marker: Marker| {
      markers
        .iter()
        .find(|placed| placed.marker == marker)
        .map(|placed| placed.square)
        .ok_or_else(|| {
          Location::START.error(AsciiBoardErrorKind::Missing(marker))
        })
    };
    Ok(Self {
      walled_board,
      actor_squares: ActorSquares([
        square_of(Marker::Actor(0))?,
        square_of(Marker::Actor(1))?,
        square_of(Marker::Actor(2))?,
        square_of(Marker::Actor(3))?,
      ]),
      goal: square_of(Marker::Goal)?,
    })
  }
}

/// The rectangle of the board that a drawing covers.
struct Area {
  rows: Range<usize>,
  cols: Range<usize>,
}

impl Area {
  fn of(drawing: &Drawing) -> Result<Self, AsciiBoardError> {
    if let Some(labels) = &drawing.labels {
      return Ok(Self {
        rows: labeled_range(&labels.rows)?,
        cols: labeled_range(&labels.cols)?,
      });
    }
    let first_col_off_board = drawing.top_walls.get(BOARD_SIZE);
    let first_row_off_board = drawing
      .rows
      .get(BOARD_SIZE)
      .and_then(|row| row.side_walls.first());
    if let Some(wall) = first_col_off_board.or(first_row_off_board) {
      return Err(wall.location.error(AsciiBoardErrorKind::OffBoard));
    }
    Ok(Self {
      rows: 0..drawing.rows.len(),
      cols: 0..drawing.top_walls.len(),
    })
  }

  fn contains(&self, square: Square) -> bool {
    let (row, col) = square.as_row_col();
    self.rows.contains(&row) && self.cols.contains(&col)
  }
}

fn labeled_range(
  labels: &[Located<usize>],
) -> Result<Range<usize>, AsciiBoardError> {
  let start = labels.first().map_or(0, |label| label.value);
  for (expected, label) in (start..).zip(labels) {
    if expected >= BOARD_SIZE {
      return Err(label.location.error(AsciiBoardErrorKind::OffBoard));
    }
    if label.value != expected {
      let kind = AsciiBoardErrorKind::LabelOrder(expected);
      return Err(label.location.error(kind));
    }
  }
  Ok(start..start + labels.len())
}

fn place_walls(
  drawing: &Drawing,
  area: &Area,
) -> Result<WalledBoard, AsciiBoardError> {
  let mut walled_board = WalledBoard::EMPTY;
  let wall_lines = [&drawing.top_walls]
    .into_iter()
    .chain(drawing.rows.iter().map(|row| &row.bottom_walls));
  for (line, walls) in (area.rows.start..).zip(wall_lines) {
    for (col, wall) in area.cols.clone().zip(walls) {
      if is_border(line) {
        expect_border(wall)?;
        continue;
      }
      walled_board.col_mut(col)[line - 1] = wall.value;
    }
  }
  for (row, drawn_row) in area.rows.clone().zip(&drawing.rows) {
    for (line, wall) in (area.cols.start..).zip(&drawn_row.side_walls) {
      if is_border(line) {
        expect_border(wall)?;
        continue;
      }
      walled_board.row_mut(row)[line - 1] = wall.value;
    }
  }
  Ok(walled_board)
}

fn expect_border(wall: &Located<bool>) -> Result<(), AsciiBoardError> {
  if !wall.value {
    return Err(wall.location.error(AsciiBoardErrorKind::OpenBorder));
  }
  Ok(())
}

fn place_markers(
  drawing: &Drawing,
  area: &Area,
) -> Result<Vec<Placed>, AsciiBoardError> {
  let drawn = drawn_markers(drawing, area);
  let fields: Vec<Placed> = drawing
    .fields
    .iter()
    .map(|field| place_field(field, area, &drawn))
    .try_collect()?;
  let markers = drawn.into_iter().chain(fields).collect_vec();
  let duplicate = markers.iter().enumerate().find(|(index, placed)| {
    markers[..*index]
      .iter()
      .any(|earlier| earlier.marker == placed.marker)
  });
  if let Some((_, placed)) = duplicate {
    let kind = AsciiBoardErrorKind::PlacedTwice(placed.marker);
    return Err(placed.location.error(kind));
  }
  Ok(markers)
}

fn drawn_markers(drawing: &Drawing, area: &Area) -> Vec<Placed> {
  area
    .rows
    .clone()
    .zip(&drawing.rows)
    .flat_map(|(row, drawn_row)| {
      area
        .cols
        .clone()
        .zip(&drawn_row.squares)
        .map(move |(col, drawn)| (Square::from_row_col(row, col), drawn))
    })
    .flat_map(|(square, drawn)| {
      let actor = drawn.value.actor.map(Marker::Actor);
      let goal = drawn.value.is_goal.then_some(Marker::Goal);
      actor.into_iter().chain(goal).map(move |marker| Placed {
        marker,
        square,
        location: drawn.location,
      })
    })
    .collect()
}

fn place_field(
  field: &Field,
  area: &Area,
  drawn: &[Placed],
) -> Result<Placed, AsciiBoardError> {
  let Field { key, value } = field;
  let marker = parse_marker(&key.value).ok_or_else(|| {
    let kind = AsciiBoardErrorKind::UnknownField(key.value.clone());
    key.location.error(kind)
  })?;
  let square = parse_square(&value.value)
    .ok_or_else(|| value.location.error(AsciiBoardErrorKind::BadSquare))?;
  // A square only has room to draw one actor, so fields place the others.
  let is_undrawable = matches!(marker, Marker::Actor(_))
    && drawn.iter().any(|placed| {
      placed.square == square && matches!(placed.marker, Marker::Actor(_))
    });
  if area.contains(square) && !is_undrawable {
    let kind = AsciiBoardErrorKind::FieldInsideGrid(marker);
    return Err(value.location.error(kind));
  }
  Ok(Placed {
    marker,
    square,
    location: key.location,
  })
}

fn parse_marker(key: &str) -> Option<Marker> {
  match key {
    "actor-0" => Some(Marker::Actor(0)),
    "actor-1" => Some(Marker::Actor(1)),
    "actor-2" => Some(Marker::Actor(2)),
    "actor-3" => Some(Marker::Actor(3)),
    "goal" => Some(Marker::Goal),
    _ => None,
  }
}

fn parse_square(value: &str) -> Option<Square> {
  let (row, col) = value.chars().collect_tuple()?;
  let (row, col) = (row.to_digit(16)?, col.to_digit(16)?);
  Some(Square::from_row_col(row as usize, col as usize))
}
