use crate::daily_date::DailyDate;
use crate::daily_date::RequestedDate;
use crate::mechanics::B64EncodedCompressedPosition;
use crate::mechanics::CheckSolutionResult;
use crate::solvers::B64EncodedCompressedSolution;
use serde::Deserialize;
use serde::Serialize;

#[cfg(feature = "web")]
use {tsify::Tsify, wasm_bindgen::prelude::wasm_bindgen};

#[derive(Deserialize, Debug)]
#[cfg_attr(feature = "web", derive(Tsify))]
pub struct DailyRequest {
  pub date: RequestedDate,
}

#[derive(Serialize, Debug)]
#[cfg_attr(feature = "web", derive(Tsify))]
pub struct DailyResponse {
  pub date: DailyDate,
  pub position: B64EncodedCompressedPosition,
}

#[derive(Deserialize, Debug)]
#[cfg_attr(feature = "web", derive(Tsify))]
pub struct CheckDailyRequest {
  pub date: RequestedDate,
  pub solution: B64EncodedCompressedSolution,
}

#[derive(Serialize, Debug)]
#[cfg_attr(feature = "web", derive(Tsify))]
pub struct CheckDailyResponse {
  pub result: CheckSolutionResult,
}
