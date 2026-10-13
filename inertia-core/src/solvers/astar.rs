use std::borrow::Borrow;

use crate::mechanics::ActorSquares;
use crate::mechanics::Direction;
use crate::mechanics::MoveBoard;
use crate::mechanics::Position;
use crate::mechanics::Square;
use crate::solvers::roll_zobrist_hash;
use crate::solvers::zobrist_hash;
use crate::solvers::BucketingPriorityQueue;
use crate::solvers::GroupMinMovesBoard;
use crate::solvers::Heuristic;
use crate::solvers::PendingVisit;
use crate::solvers::Solution;
use crate::solvers::SolutionStep;
use crate::solvers::VisitedEntry;
use crate::solvers::VisitedTable;

struct QueueData {
  actor_squares: ActorSquares,
  depth: u16,
}

pub fn solve_position<P: Borrow<Position>>(
  position: P,
  max_depth: usize,
) -> Option<Solution> {
  let Position {
    walled_board,
    actor_squares,
    goal,
  } = position.borrow();
  let board = MoveBoard::from(walled_board);
  solve(&board, *goal, *actor_squares, max_depth)
}

pub fn solve(
  board: &MoveBoard,
  goal: Square,
  actor_squares: ActorSquares,
  max_depth: usize,
) -> Option<Solution> {
  let heuristic_board = GroupMinMovesBoard::from_move_board(board, goal);
  let mut queue = BucketingPriorityQueue::with_capacities(256, 1024);
  let mut visited = VisitedTable::with_initial_capacity_bits(10);

  visited.visit(visited.prepare(
    zobrist_hash(actor_squares.as_bytes()),
    VisitedEntry::new(actor_squares, actor_squares.0[0], actor_squares.0[0], 0),
  ));
  queue.push(
    QueueData {
      actor_squares,
      depth: 0,
    },
    heuristic_board.get_heuristic(actor_squares) as usize,
  );

  #[cfg(feature = "visited-nodes")]
  let mut visited_nodes = 0;
  loop {
    let queue_data = queue.pop();
    let QueueData {
      actor_squares,
      depth,
    } = match queue_data {
      Some(queue_data) => queue_data,
      None => {
        #[cfg(feature = "visited-nodes")]
        print!("[{} visited nodes] ", visited_nodes);
        return None;
      }
    };

    #[cfg(feature = "visited-nodes")]
    {
      visited_nodes += 1;
    }

    if depth as usize > max_depth {
      #[cfg(feature = "visited-nodes")]
      print!("[{} visited nodes] ", visited_nodes);
      return None;
    }

    if actor_squares.0.contains(&goal) {
      #[cfg(feature = "visited-nodes")]
      print!("[{} visited nodes] ", visited_nodes);
      return Some(reconstruct_solution(actor_squares, depth, &visited));
    }

    visited.reserve(16);

    let depth_after_move = depth + 1;
    let parent_hash = zobrist_hash(actor_squares.as_bytes());
    let move_destinations =
      board.get_all_actor_move_destinations(actor_squares);

    let mut children = [(PendingVisit::EMPTY, actor_squares); 16];
    let mut child_count = 0;
    for (actor_index, &actor_square) in actor_squares.0.iter().enumerate() {
      let move_destinations = move_destinations[actor_index];
      for move_index in 0..4 {
        let move_destination = move_destinations[move_index];
        if move_destination == actor_square {
          continue;
        }
        let mut new_actor_squares = actor_squares;
        new_actor_squares.0[actor_index] = move_destination;

        let visited_key =
          roll_zobrist_hash(parent_hash, actor_square.0, move_destination.0);
        let visited_entry = VisitedEntry::new(
          new_actor_squares,
          actor_square,
          move_destination,
          depth_after_move,
        );
        children[child_count] = (
          visited.prepare(visited_key, visited_entry),
          new_actor_squares,
        );
        child_count += 1;
      }
    }

    for &(pending, new_actor_squares) in &children[..child_count] {
      if !visited.visit(pending) {
        continue;
      }
      queue.push(
        QueueData {
          actor_squares: new_actor_squares,
          depth: depth_after_move,
        },
        depth_after_move as usize
          + heuristic_board.get_heuristic(new_actor_squares) as usize,
      );
    }
  }
}

#[cold]
fn reconstruct_solution(
  actor_squares: ActorSquares,
  depth: u16,
  visited: &VisitedTable,
) -> Solution {
  let mut solution_steps = Vec::with_capacity(depth as usize);
  let mut current_actor_squares = actor_squares;
  for _ in 0..depth {
    let entry = visited
      .get(current_actor_squares)
      .expect("parent must be visited");
    let (from, to) = (entry.from(), entry.to());
    let idx = current_actor_squares
      .0
      .iter()
      .position(|&square| square == to)
      .expect("moved actor must be present");
    solution_steps.push(SolutionStep {
      actor: idx as u8,
      direction: match to.0 as i16 - from.0 as i16 {
        -255..=-16 => Direction::Up,
        -15..=-1 => Direction::Left,
        1..=15 => Direction::Right,
        16..=255 => Direction::Down,
        _ => unreachable!(),
      },
    });
    current_actor_squares.0[idx] = from;
  }
  solution_steps.reverse();
  Solution(solution_steps)
}

#[cfg(test)]
mod test {
  use super::*;

  #[test]
  fn test_already_solved() {
    let solution = solve(
      &MoveBoard::EMPTY,
      Square(0),
      ActorSquares([Square(0), Square(1), Square(2), Square(3)]),
      1,
    );
    assert_eq!(solution, Some(Solution(vec![])));
  }

  #[test]
  fn test_empty_solve_in_one() {
    let solution = solve(
      &MoveBoard::EMPTY,
      Square(0),
      ActorSquares([Square(1), Square(2), Square(3), Square(4)]),
      1,
    );
    assert_eq!(solution, Some(Solution(vec![(0, Direction::Left).into()])));
  }

  #[test]
  fn test_empty_solve_in_one_reverse() {
    let solution = solve(
      &MoveBoard::EMPTY,
      Square(0),
      ActorSquares([Square(4), Square(3), Square(2), Square(1)]),
      1,
    );
    assert_eq!(solution, Some(Solution(vec![(3, Direction::Left).into()])));
  }

  #[test]
  fn test_empty_solve_in_one_below_max() {
    let solution = solve(
      &MoveBoard::EMPTY,
      Square(0),
      ActorSquares([Square(4), Square(3), Square(2), Square(1)]),
      10,
    );
    assert_eq!(solution, Some(Solution(vec![(3, Direction::Left).into()])));
  }

  #[test]
  fn test_empty_no_solve_in_one() {
    let solution = solve(
      &MoveBoard::EMPTY,
      Square(0),
      ActorSquares([Square(17), Square(18), Square(19), Square(20)]),
      1,
    );
    assert_eq!(solution, None);
  }

  #[test]
  fn test_empty_solve_in_two() {
    let solution = solve(
      &MoveBoard::EMPTY,
      Square(0),
      ActorSquares([Square(17), Square(18), Square(19), Square(20)]),
      2,
    );
    assert_eq!(
      solution,
      Some(Solution(vec![
        (3, Direction::Up).into(),
        (3, Direction::Left).into()
      ]))
    );
  }

  #[test]
  fn test_empty_solve_in_three() {
    let solution = solve(
      &MoveBoard::EMPTY,
      Square(17),
      ActorSquares([Square(14), Square(15), Square(49), Square(255)]),
      3,
    );
    assert_eq!(
      solution,
      Some(Solution(vec![
        (0, Direction::Left).into(),
        (1, Direction::Left).into(),
        (2, Direction::Up).into()
      ]))
    );
  }
}
