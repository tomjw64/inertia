import { Solution } from 'inertia-core';
import { expect, test } from 'vitest';
import {
  FRESH_PROGRESS,
  reduceSoloProgress,
  SoloProgress,
  SoloProgressEvent,
} from './solo-progress';

const NOW = 10_000;
const SOLUTION: Solution = [{ actor: 0, direction: 'Up' }];

const RUNNING: SoloProgress = {
  moves: SOLUTION,
  attempts: [],
  timer: { state: 'running', elapsedMillis: 500, since: 9_000 },
};
const PAUSED: SoloProgress = {
  ...RUNNING,
  timer: { state: 'paused', elapsedMillis: 1_500 },
};
const FINISHED: SoloProgress = {
  ...PAUSED,
  attempts: [
    { timeMillis: 1_500, outcome: 'ComparableSolution', solution: SOLUTION },
  ],
};

test.each<{
  name: string;
  progress: SoloProgress;
  event: SoloProgressEvent;
  expected: SoloProgress;
}>([
  {
    name: 'move appends the step',
    progress: RUNNING,
    event: { type: 'move', step: { actor: 1, direction: 'Left' } },
    expected: {
      ...RUNNING,
      moves: [...SOLUTION, { actor: 1, direction: 'Left' }],
    },
  },
  {
    name: 'reset clears only the moves',
    progress: FINISHED,
    event: { type: 'reset' },
    expected: { ...FINISHED, moves: [] },
  },
  {
    name: 'attemptChecked keeps the timer running without a finishing outcome',
    progress: { ...RUNNING, moves: [] },
    event: {
      type: 'attemptChecked',
      solution: SOLUTION,
      outcome: 'InferiorSolution',
    },
    expected: {
      ...RUNNING,
      moves: [],
      attempts: [
        { timeMillis: 1_500, outcome: 'InferiorSolution', solution: SOLUTION },
      ],
    },
  },
  {
    name: 'attemptChecked pauses the timer with a finishing outcome',
    progress: RUNNING,
    event: {
      type: 'attemptChecked',
      solution: SOLUTION,
      outcome: 'ComparableSolution',
    },
    expected: FINISHED,
  },
  {
    name: 'visible starts a paused timer',
    progress: FRESH_PROGRESS,
    event: { type: 'visible' },
    expected: {
      ...FRESH_PROGRESS,
      timer: { state: 'running', elapsedMillis: 0, since: NOW },
    },
  },
  {
    name: 'visible keeps a running timer',
    progress: RUNNING,
    event: { type: 'visible' },
    expected: RUNNING,
  },
  {
    name: 'visible keeps a finished puzzle paused',
    progress: FINISHED,
    event: { type: 'visible' },
    expected: FINISHED,
  },
  {
    name: 'hidden folds the running interval into the elapsed time',
    progress: RUNNING,
    event: { type: 'hidden' },
    expected: PAUSED,
  },
  {
    name: 'hidden ignores a running interval that starts in the future',
    progress: {
      ...RUNNING,
      timer: { state: 'running', elapsedMillis: 1_500, since: NOW + 1 },
    },
    event: { type: 'hidden' },
    expected: PAUSED,
  },
  {
    name: 'hidden keeps a paused timer',
    progress: PAUSED,
    event: { type: 'hidden' },
    expected: PAUSED,
  },
])('$name', ({ progress, event, expected }) => {
  expect(reduceSoloProgress(progress, event, NOW)).toEqual(expected);
});
