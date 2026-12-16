mod js_ffi;
mod log;

use self::log::console_debug;
use self::log::console_log;
use crate::mechanics::ActorSquares;
use crate::mechanics::B64EncodedCompressedPosition;
use crate::mechanics::CheckSolutionResult;
use crate::mechanics::CompressedPosition;
use crate::mechanics::Direction;
use crate::mechanics::ExpandedBitBoard;
use crate::mechanics::MoveBoard;
use crate::mechanics::Position;
use crate::mechanics::SolvedPosition;
use crate::mechanics::Square;
use crate::solvers::B64EncodedCompressedSolution;
use crate::solvers::CompressedSolution;
use crate::solvers::Difficulty;
use crate::solvers::GroupMinMovesBoard;
use crate::solvers::HeuristicValue;
use crate::solvers::MinAssistsBoard;
use crate::solvers::MinCrawlsBoard;
use crate::solvers::MinMovesBoard;
use crate::solvers::Solution;
use crate::solvers::astar;
use crate::solvers::difficulty::get_solution_difficulty;
use crate::state::data::PlayerBids;
use serde::Deserialize;
use serde::Serialize;
use serde_with::serde_as;
use tsify::Ts;
use tsify::Tsify;
use wasm_bindgen::prelude::*;

#[serde_as]
#[derive(Debug, Serialize, Deserialize, Tsify)]
pub struct ExpandedBitBoardWrapper(
  #[serde_as(as = "[_; 256]")] ExpandedBitBoard,
);

#[serde_as]
#[derive(Debug, Serialize, Deserialize, Tsify)]
pub struct MetaBoardWrapper {
  #[serde_as(as = "[_; 256]")]
  squares: [HeuristicValue; 256],
}

#[wasm_bindgen]
pub fn set_panic_hook() {
  #[cfg(feature = "console_error_panic_hook")]
  console_error_panic_hook::set_once();
}

#[wasm_bindgen]
pub fn get_movement_ray_for_actor(
  board_position: Ts<Position>,
  actor: usize,
  direction: Ts<Direction>,
) -> Result<Ts<ExpandedBitBoardWrapper>, JsError> {
  let Position {
    walled_board,
    actor_squares,
    ..
  } = board_position.to_rust()?;
  let direction = direction.to_rust()?;
  let expanded_bitboard = match actor {
    0..=3 => MoveBoard::from(&walled_board)
      .get_movement_ray(actor_squares.0[actor], actor_squares, direction)
      .to_expanded(),
    _ => [false; 256],
  };
  Ok(ExpandedBitBoardWrapper(expanded_bitboard).into_ts()?)
}

#[wasm_bindgen]
pub fn get_movement_for_actor(
  board_position: Ts<Position>,
  actor: usize,
  direction: Ts<Direction>,
) -> Result<Ts<Square>, JsError> {
  let Position {
    walled_board,
    actor_squares,
    ..
  } = board_position.to_rust()?;
  let direction = direction.to_rust()?;
  let square = match actor {
    0..=3 => MoveBoard::from(&walled_board).get_move_destination(
      actor_squares.0[actor],
      actor_squares,
      direction,
    ),
    _ => Square(0),
  };
  Ok(square.into_ts()?)
}

#[wasm_bindgen]
pub fn apply_solution(
  board_position: Ts<Position>,
  solution: Ts<Solution>,
) -> Result<Ts<ActorSquares>, JsError> {
  let actor_squares = board_position
    .to_rust()?
    .apply_solution(&solution.to_rust()?);
  Ok(actor_squares.into_ts()?)
}

#[wasm_bindgen]
pub fn is_solution(
  board_position: Ts<Position>,
  solution: Ts<Solution>,
) -> Result<bool, JsError> {
  Ok(board_position.to_rust()?.is_solution(&solution.to_rust()?))
}

#[wasm_bindgen]
pub fn check_solution(
  board_position: Ts<Position>,
  optimal_solution: Ts<Solution>,
  solution: Ts<Solution>,
) -> Result<Ts<CheckSolutionResult>, JsError> {
  let solved_position = SolvedPosition {
    position: board_position.to_rust()?,
    solution: optimal_solution.to_rust()?,
  };
  Ok(
    solved_position
      .check_solution(&solution.to_rust()?)
      .into_ts()?,
  )
}

#[wasm_bindgen]
pub fn get_difficulty(
  solution: Ts<Solution>,
) -> Result<Ts<Difficulty>, JsError> {
  Ok(get_solution_difficulty(&solution.to_rust()?).into_ts()?)
}

#[wasm_bindgen]
pub fn get_next_solver(
  player_bids: Ts<PlayerBids>,
) -> Result<Option<u32>, JsError> {
  Ok(player_bids.to_rust()?.get_next_solver().map(|id| id.0))
}

#[wasm_bindgen]
pub fn decode_position(
  bytes: Ts<B64EncodedCompressedPosition>,
) -> Result<Option<Ts<Position>>, JsError> {
  CompressedPosition::try_from(bytes.to_rust()?)
    .ok()
    .and_then(|compressed| Position::try_from(compressed).ok())
    .map(|position| position.into_ts())
    .transpose()
    .map_err(JsError::from)
}

#[wasm_bindgen]
pub fn encode_position(
  position: Ts<Position>,
) -> Result<Ts<B64EncodedCompressedPosition>, JsError> {
  Ok(
    B64EncodedCompressedPosition::from(CompressedPosition::from(
      position.to_rust()?,
    ))
    .into_ts()?,
  )
}

#[wasm_bindgen]
pub fn decode_solution(
  bytes: Ts<B64EncodedCompressedSolution>,
) -> Result<Option<Ts<Solution>>, JsError> {
  CompressedSolution::try_from(bytes.to_rust()?)
    .ok()
    .and_then(|compressed| Solution::try_from(compressed).ok())
    .map(|solution| solution.into_ts())
    .transpose()
    .map_err(JsError::from)
}

#[wasm_bindgen]
pub fn encode_solution(
  solution: Ts<Solution>,
) -> Result<Ts<B64EncodedCompressedSolution>, JsError> {
  Ok(
    B64EncodedCompressedSolution::from(CompressedSolution::from(
      solution.to_rust()?,
    ))
    .into_ts()?,
  )
}

#[wasm_bindgen]
pub fn get_group_min_moves_board(
  board_position: Ts<Position>,
) -> Result<Ts<MetaBoardWrapper>, JsError> {
  let Position {
    walled_board, goal, ..
  } = board_position.to_rust()?;
  let board = MoveBoard::from(&walled_board);
  let GroupMinMovesBoard { squares } =
    GroupMinMovesBoard::from_move_board(&board, goal);
  Ok(MetaBoardWrapper { squares }.into_ts()?)
}

#[wasm_bindgen]
pub fn get_min_moves_board(
  board_position: Ts<Position>,
) -> Result<Ts<MetaBoardWrapper>, JsError> {
  let Position {
    walled_board, goal, ..
  } = board_position.to_rust()?;
  let board = MoveBoard::from(&walled_board);
  let MinMovesBoard { squares } = MinMovesBoard::from_move_board(&board, goal);
  Ok(MetaBoardWrapper { squares }.into_ts()?)
}

#[wasm_bindgen]
pub fn get_min_assists_board(
  board_position: Ts<Position>,
) -> Result<Ts<MetaBoardWrapper>, JsError> {
  let Position {
    walled_board, goal, ..
  } = board_position.to_rust()?;
  let board = MoveBoard::from(&walled_board);
  let MinAssistsBoard { squares } =
    MinAssistsBoard::from_move_board(&board, goal);
  Ok(MetaBoardWrapper { squares }.into_ts()?)
}

#[wasm_bindgen]
pub fn get_min_crawls_board(
  board_position: Ts<Position>,
) -> Result<Ts<MetaBoardWrapper>, JsError> {
  let Position {
    walled_board, goal, ..
  } = board_position.to_rust()?;
  let board = MoveBoard::from(&walled_board);
  let MinCrawlsBoard { squares } =
    MinCrawlsBoard::from_move_board(&board, goal);
  Ok(MetaBoardWrapper { squares }.into_ts()?)
}

#[wasm_bindgen]
pub fn solve(
  board_position: Ts<Position>,
) -> Result<Option<Ts<Solution>>, JsError> {
  let Position {
    walled_board,
    actor_squares,
    goal,
  } = board_position.to_rust()?;
  let board = MoveBoard::from(&walled_board);

  astar::solve(&board, goal, actor_squares, 255)
    .map(|solution| solution.into_ts())
    .transpose()
    .map_err(JsError::from)
}
