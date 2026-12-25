use crate::daily_date::DailyDate;
use crate::mechanics::B64EncodedCompressedPosition;
use crate::mechanics::CheckSolutionResult;
use crate::mechanics::CompressedPosition;
use crate::mechanics::SolvedPosition;
use crate::solvers::B64EncodedCompressedSolution;
use crate::solvers::CompressedSolution;
use chrono::NaiveDate;
use serde::Deserialize;
use serde::Serialize;

#[cfg(feature = "web")]
use {tsify::Tsify, wasm_bindgen::prelude::wasm_bindgen};

#[derive(Deserialize, Debug)]
#[cfg_attr(feature = "web", derive(Tsify))]
pub struct DailyRequest {
  #[cfg_attr(feature = "web", tsify(type = "string"))]
  pub date: NaiveDate,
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
  pub date: DailyDate,
  pub solution: B64EncodedCompressedSolution,
}

#[derive(Serialize, Debug)]
#[cfg_attr(feature = "web", derive(Tsify))]
pub struct CheckDailyResponse {
  pub result: CheckSolutionResult,
}

#[derive(Serialize, Debug)]
#[cfg_attr(feature = "web", derive(Tsify))]
pub struct PracticeResponse {
  pub position: B64EncodedCompressedPosition,
  pub solution: B64EncodedCompressedSolution,
}

impl From<SolvedPosition> for PracticeResponse {
  fn from(SolvedPosition { position, solution }: SolvedPosition) -> Self {
    Self {
      position: CompressedPosition::from(position).into(),
      solution: CompressedSolution::from(solution).into(),
    }
  }
}
