use inertia_core::mechanics::SolvedPosition;
use inertia_core::solvers::DifficultyRange;
use sqlx::SqlitePool;

use crate::db_utils::get_position_from_db_coordinates;
use crate::db_utils::get_random_db_position_coordinates_in_difficulty_range;

#[derive(Debug, Clone)]
pub struct DifficultyDbBoardGenerator {
  db_pool: SqlitePool,
  difficulty_range: DifficultyRange,
}

impl DifficultyDbBoardGenerator {
  pub fn new(db_pool: SqlitePool, difficulty_range: DifficultyRange) -> Self {
    Self {
      db_pool,
      difficulty_range,
    }
  }

  pub async fn generate_solved_position(&self) -> SolvedPosition {
    get_position_from_db_coordinates(
      &self.db_pool,
      get_random_db_position_coordinates_in_difficulty_range(
        self.difficulty_range,
      ),
    )
    .await
    .unwrap_or_else(|err| {
      tracing::error!("Error fetching solved position: {}", err);
      SolvedPosition::default()
    })
  }
}
