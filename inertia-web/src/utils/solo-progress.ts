import { CheckSolutionResult, Solution, SolutionStep } from 'inertia-core';
import { CHECK_SOLUTION_RESULTS } from './check-solution-result';

export type SoloAttempt = {
  timeMillis: number;
  outcome: CheckSolutionResult;
  solution: Solution;
};

export type SoloTimer =
  | { state: 'paused'; elapsedMillis: number }
  | { state: 'running'; elapsedMillis: number; since: number };

export type SoloProgress = {
  moves: Solution;
  attempts: SoloAttempt[];
  timer: SoloTimer;
};

export type SoloProgressEvent =
  | { type: 'move'; step: SolutionStep }
  | { type: 'reset' }
  | {
      type: 'attemptChecked';
      solution: Solution;
      outcome: CheckSolutionResult;
    }
  | { type: 'visible' }
  | { type: 'hidden' };

export const FRESH_PROGRESS: SoloProgress = {
  moves: [],
  attempts: [],
  timer: { state: 'paused', elapsedMillis: 0 },
};

const FINISHING_OUTCOMES: CheckSolutionResult[] = [
  CHECK_SOLUTION_RESULTS.ComparableSolution,
  CHECK_SOLUTION_RESULTS.SuperiorSolution,
];

export const isFinishingOutcome = (outcome: CheckSolutionResult) =>
  FINISHING_OUTCOMES.includes(outcome);

export const isFinished = ({ attempts }: SoloProgress) =>
  attempts.some(({ outcome }) => isFinishingOutcome(outcome));

export const getElapsedMillis = (timer: SoloTimer, now: number) => {
  if (timer.state === 'paused') {
    return timer.elapsedMillis;
  }
  return timer.elapsedMillis + Math.max(0, now - timer.since);
};

const pauseTimer = (timer: SoloTimer, now: number): SoloTimer => ({
  state: 'paused',
  elapsedMillis: getElapsedMillis(timer, now),
});

export const reduceSoloProgress = (
  progress: SoloProgress,
  event: SoloProgressEvent,
  now: number,
): SoloProgress => {
  const { moves, attempts, timer } = progress;
  switch (event.type) {
    case 'move':
      return { ...progress, moves: [...moves, event.step] };
    case 'reset':
      return { ...progress, moves: [] };
    case 'attemptChecked': {
      const { solution, outcome } = event;
      const timeMillis = getElapsedMillis(timer, now);
      return {
        ...progress,
        attempts: [...attempts, { timeMillis, outcome, solution }],
        timer: isFinishingOutcome(outcome) ? pauseTimer(timer, now) : timer,
      };
    }
    case 'visible':
      if (timer.state === 'running' || isFinished(progress)) {
        return progress;
      }
      return { ...progress, timer: { ...timer, state: 'running', since: now } };
    case 'hidden':
      if (timer.state === 'paused') {
        return progress;
      }
      return { ...progress, timer: pauseTimer(timer, now) };
  }
};
