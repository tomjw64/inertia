use std::ops::Range;

use itertools::Itertools;

use super::BOARD_SIZE;
use super::drawing::Drawing;
use super::drawing::Edge;
use super::drawing::Field;
use super::drawing::FieldKey;
use super::drawing::FieldValue;
use super::drawing::Grid;
use super::drawing::Label;
use super::drawing::Located;
use super::error::AsciiBoardErrorKind;
use super::error::Marker;
use super::is_border;
use crate::mechanics::ActorSquares;
use crate::mechanics::Position;
use crate::mechanics::Square;
use crate::mechanics::WalledBoard;

#[derive(Copy, Clone)]
struct Placed {
  marker: Located<Marker>,
  square: Square,
}

impl TryFrom<Drawing> for Position {
  type Error = Located<AsciiBoardErrorKind>;

  fn try_from(drawing: Drawing) -> Result<Self, Self::Error> {
    let grid = drawing
      .grid
      .map_or(Ok(PlacedGrid::EMPTY), PlacedGrid::try_from)?;
    let markers = place_markers(&drawing.fields, &grid)?;
    let square_of = |marker: Marker| {
      markers
        .iter()
        .find(|placed| placed.marker.value == marker)
        .map(|placed| placed.square)
        .ok_or(Located {
          value: AsciiBoardErrorKind::Missing(marker),
          offset: 0,
        })
    };
    Ok(Self {
      walled_board: grid.walled_board,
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

struct PlacedGrid {
  area: Area,
  walled_board: WalledBoard,
  markers: Vec<Placed>,
}

impl PlacedGrid {
  const EMPTY: Self = Self {
    area: Area {
      rows: 0..0,
      cols: 0..0,
    },
    walled_board: WalledBoard::EMPTY,
    markers: Vec::new(),
  };
}

impl TryFrom<Grid> for PlacedGrid {
  type Error = Located<AsciiBoardErrorKind>;

  fn try_from(grid: Grid) -> Result<Self, Self::Error> {
    let area = Area {
      rows: labeled_range(grid.rows.iter().map(|row| &row.label))?,
      cols: labeled_range(&grid.col_labels)?,
    };
    Ok(Self {
      walled_board: place_walls(&grid, &area)?,
      markers: drawn_markers(&grid, &area),
      area,
    })
  }
}

struct Area {
  rows: Range<usize>,
  cols: Range<usize>,
}

impl Area {
  fn contains(&self, square: Square) -> bool {
    let (row, col) = square.as_row_col();
    self.rows.contains(&row) && self.cols.contains(&col)
  }
}

fn labeled_range<'a>(
  labels: impl IntoIterator<Item = &'a Located<Label>>,
) -> Result<Range<usize>, Located<AsciiBoardErrorKind>> {
  let labels = labels.into_iter().collect_vec();
  let start = labels.first().map_or(0, |label| label.value.0);
  for (expected, label) in (start..).zip(&labels) {
    if expected >= BOARD_SIZE {
      return Err(label.error(AsciiBoardErrorKind::OffBoard));
    }
    if label.value.0 != expected {
      let kind = AsciiBoardErrorKind::LabelOrder(expected);
      return Err(label.error(kind));
    }
  }
  Ok(start..start + labels.len())
}

fn place_walls(
  grid: &Grid,
  area: &Area,
) -> Result<WalledBoard, Located<AsciiBoardErrorKind>> {
  let mut walled_board = WalledBoard::EMPTY;
  let edge_lines = [&grid.top_edges]
    .into_iter()
    .chain(grid.rows.iter().map(|row| &row.bottom_edges));
  for (line, edges) in (area.rows.start..).zip(edge_lines) {
    for (col, edge) in area.cols.clone().zip(edges) {
      if is_border(line) {
        expect_border(edge)?;
        continue;
      }
      walled_board.col_mut(col)[line - 1] = edge.value == Edge::Wall;
    }
  }
  for (row, drawn_row) in area.rows.clone().zip(&grid.rows) {
    for (line, edge) in (area.cols.start..).zip(&drawn_row.side_edges) {
      if is_border(line) {
        expect_border(edge)?;
        continue;
      }
      walled_board.row_mut(row)[line - 1] = edge.value == Edge::Wall;
    }
  }
  Ok(walled_board)
}

fn expect_border(
  edge: &Located<Edge>,
) -> Result<(), Located<AsciiBoardErrorKind>> {
  if edge.value == Edge::Open {
    return Err(edge.error(AsciiBoardErrorKind::OpenBorder));
  }
  Ok(())
}

fn place_markers(
  fields: &[Field],
  grid: &PlacedGrid,
) -> Result<Vec<Placed>, Located<AsciiBoardErrorKind>> {
  let fields: Vec<Placed> = fields
    .iter()
    .map(|field| place_field(field, grid))
    .try_collect()?;
  let markers = grid.markers.iter().copied().chain(fields).collect_vec();
  let duplicate = markers
    .iter()
    .duplicates_by(|placed| placed.marker.value)
    .next();
  if let Some(placed) = duplicate {
    let kind = AsciiBoardErrorKind::PlacedTwice(placed.marker.value);
    return Err(placed.marker.error(kind));
  }
  Ok(markers)
}

fn drawn_markers(grid: &Grid, area: &Area) -> Vec<Placed> {
  area
    .rows
    .clone()
    .zip(&grid.rows)
    .flat_map(|(row, drawn_row)| {
      area
        .cols
        .clone()
        .zip(&drawn_row.squares)
        .map(move |(col, drawn)| (Square::from_row_col(row, col), drawn))
    })
    .flat_map(|(square, drawn)| {
      let actor = drawn.actor.value.map(Marker::Actor);
      let goal = drawn.is_goal.then_some(Marker::Goal);
      actor.into_iter().chain(goal).map(move |marker| Placed {
        marker: Located {
          value: marker,
          offset: drawn.actor.offset,
        },
        square,
      })
    })
    .collect()
}

fn place_field(
  field: &Field,
  grid: &PlacedGrid,
) -> Result<Placed, Located<AsciiBoardErrorKind>> {
  let Field { key, value } = field;
  let marker = parse_marker(&key.value).ok_or_else(|| {
    let kind = AsciiBoardErrorKind::UnknownField(key.value.0.clone());
    key.error(kind)
  })?;
  let square = parse_square(&value.value)
    .ok_or_else(|| value.error(AsciiBoardErrorKind::BadSquare))?;
  // Without this check, the error below could say that a drawn marker must be
  // drawn.
  if grid
    .markers
    .iter()
    .any(|placed| placed.marker.value == marker)
  {
    let kind = AsciiBoardErrorKind::PlacedTwice(marker);
    return Err(key.error(kind));
  }
  // A square only has room to draw one actor, so fields place the others.
  let is_undrawable = matches!(marker, Marker::Actor(_))
    && grid.markers.iter().any(|placed| {
      placed.square == square && matches!(placed.marker.value, Marker::Actor(_))
    });
  if grid.area.contains(square) && !is_undrawable {
    let kind = AsciiBoardErrorKind::FieldInsideGrid(marker);
    return Err(value.error(kind));
  }
  Ok(Placed {
    marker: Located {
      value: marker,
      offset: key.offset,
    },
    square,
  })
}

fn parse_marker(FieldKey(key): &FieldKey) -> Option<Marker> {
  match key.as_str() {
    "actor-0" => Some(Marker::Actor(0)),
    "actor-1" => Some(Marker::Actor(1)),
    "actor-2" => Some(Marker::Actor(2)),
    "actor-3" => Some(Marker::Actor(3)),
    "goal" => Some(Marker::Goal),
    _ => None,
  }
}

fn parse_square(FieldValue(value): &FieldValue) -> Option<Square> {
  let (row, col) = value.chars().collect_tuple()?;
  let (row, col) = (row.to_digit(16)?, col.to_digit(16)?);
  Some(Square::from_row_col(row as usize, col as usize))
}
