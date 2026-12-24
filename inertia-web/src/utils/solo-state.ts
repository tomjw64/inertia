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

export type NotStarted = { type: 'notStarted' };
export type Playing = SoloPlay & { type: 'playing'; since: number };
export type Paused = SoloPlay & { type: 'paused' };
export type Finished = SoloPlay & { type: 'finished' };

export type SoloState = NotStarted | Playing | Paused | Finished;

const FINISHING_OUTCOMES: CheckSolutionResult[] = [
  CHECK_SOLUTION_RESULTS.ComparableSolution,
  CHECK_SOLUTION_RESULTS.SuperiorSolution,
];

export const isFinishingOutcome = (outcome: CheckSolutionResult) =>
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

export const start = (now: number): Playing => ({
  type: 'playing',
  moves: [],
  attempts: [],
  elapsedMillis: 0,
  since: now,
});

export const pause = (playing: Playing, now: number): Paused => ({
  type: 'paused',
  moves: playing.moves,
  attempts: playing.attempts,
  elapsedMillis: getElapsedMillis(playing, now),
});

export const resume = (paused: Paused, now: number): Playing => ({
  ...paused,
  type: 'playing',
  since: now,
});

export const move = (playing: Playing, step: SolutionStep): Playing => ({
  ...playing,
  moves: [...playing.moves, step],
});

export const clearMoves = (playing: Playing): Playing => ({
  ...playing,
  moves: [],
});

export const abandonAttempt = (playing: Playing, now: number): Playing => ({
  ...playing,
  moves: [],
  attempts: [
    ...playing.attempts,
    {
      timeMillis: getElapsedMillis(playing, now),
      outcome: CHECK_SOLUTION_RESULTS.NotASolution,
      solution: playing.moves,
    },
  ],
});

export const recordAttempt = (
  state: Playing | Paused | Finished,
  solution: Solution,
  outcome: CheckSolutionResult,
  now: number,
): Playing | Paused | Finished => {
  const timeMillis = getElapsedMillis(state, now);
  const attempts = [...state.attempts, { timeMillis, outcome, solution }];
  if (!isFinishingOutcome(outcome)) {
    return { ...state, attempts };
  }
  return {
    type: 'finished',
    moves: state.moves,
    attempts,
    elapsedMillis: timeMillis,
  };
};
