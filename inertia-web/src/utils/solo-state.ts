import { CheckSolutionResult, Solution, SolutionStep } from 'inertia-core';
import { CHECK_SOLUTION_RESULTS } from './check-solution-result';

export type SoloAttempt = {
  timeMillis: number;
  outcome: CheckSolutionResult;
  solution: Solution;
};

type SoloPlay = {
  moves: Solution;
  attempts: SoloAttempt[];
  elapsedMillis: number;
};

type NotStarted = { type: 'notStarted' };
export type Playing = SoloPlay & { type: 'playing'; since: number };
type Paused = SoloPlay & { type: 'paused' };
export type Finished = SoloPlay & { type: 'finished' };

export type SoloState = NotStarted | Playing | Paused | Finished;

export type SoloTransition = (state: SoloState, now: number) => SoloState;

export const NOT_STARTED: SoloState = { type: 'notStarted' };

const FINISHING_OUTCOMES: CheckSolutionResult[] = [
  CHECK_SOLUTION_RESULTS.ComparableSolution,
  CHECK_SOLUTION_RESULTS.SuperiorSolution,
];

const isFinishingOutcome = (outcome: CheckSolutionResult) =>
  FINISHING_OUTCOMES.includes(outcome);

export const getElapsedMillis = (state: SoloState, now: number) => {
  switch (state.type) {
    case 'notStarted':
      return 0;
    case 'playing':
      return state.elapsedMillis + Math.max(0, now - state.since);
    case 'paused':
    case 'finished':
      return state.elapsedMillis;
  }
};

export const play: SoloTransition = (state, now) => {
  switch (state.type) {
    case 'notStarted':
      return {
        type: 'playing',
        moves: [],
        attempts: [],
        elapsedMillis: 0,
        since: now,
      };
    case 'paused':
      return { ...state, type: 'playing', since: now };
    case 'playing':
    case 'finished':
      return state;
  }
};

export const pause: SoloTransition = (state, now) => {
  if (state.type !== 'playing') {
    return state;
  }
  return {
    type: 'paused',
    moves: state.moves,
    attempts: state.attempts,
    elapsedMillis: getElapsedMillis(state, now),
  };
};

export const move =
  (step: SolutionStep): SoloTransition =>
  (state) => {
    if (state.type !== 'playing') {
      return state;
    }
    return { ...state, moves: [...state.moves, step] };
  };

export const clearMoves: SoloTransition = (state) => {
  if (state.type !== 'playing') {
    return state;
  }
  return { ...state, moves: [] };
};

export const recordAttempt =
  (attempt: SoloAttempt): SoloTransition =>
  (state) => {
    if (state.type === 'notStarted') {
      return state;
    }
    const attempts = [...state.attempts, attempt];
    if (state.type === 'finished' || !isFinishingOutcome(attempt.outcome)) {
      return { ...state, attempts };
    }
    return {
      type: 'finished',
      moves: attempt.solution,
      attempts,
      elapsedMillis: attempt.timeMillis,
    };
  };

export const abandonAttempt: SoloTransition = (state, now) => {
  if (state.type !== 'playing') {
    return state;
  }
  const attempt = {
    timeMillis: getElapsedMillis(state, now),
    outcome: CHECK_SOLUTION_RESULTS.NotASolution,
    solution: state.moves,
  };
  return { ...state, moves: [], attempts: [...state.attempts, attempt] };
};
