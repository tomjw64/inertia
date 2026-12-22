import { encode_solution, Solution } from 'inertia-core';
import { expect, test } from 'vitest';
import {
  parseDailyProgress,
  serializeDailyProgress,
} from './daily-progress-storage';
import { FRESH_PROGRESS, SoloProgress } from './solo-progress';

const POSITION = 'position';
const MOVES: Solution = [
  { actor: 3, direction: 'Right' },
  { actor: 0, direction: 'Up' },
  { actor: 1, direction: 'Left' },
];
const PROGRESS: SoloProgress = {
  moves: MOVES,
  attempts: [
    { timeMillis: 1_000, outcome: 'NotASolution', solution: MOVES.slice(1) },
  ],
  timer: { state: 'running', elapsedMillis: 500, since: 9_000 },
};
const STORED = {
  version: 1,
  position: POSITION,
  moves: encode_solution(MOVES),
  attempts: [
    {
      timeMillis: 1_000,
      outcome: 'NotASolution',
      solution: encode_solution(MOVES.slice(1)),
    },
  ],
  timer: { state: 'running', elapsedMillis: 500, since: 9_000 },
};

test.each<{ name: string; stored: string; expected: SoloProgress }>([
  {
    name: 'valid progress',
    stored: JSON.stringify(STORED),
    expected: PROGRESS,
  },
  {
    name: 'serialized progress',
    stored: serializeDailyProgress(POSITION, PROGRESS),
    expected: PROGRESS,
  },
  {
    name: 'wrong version',
    stored: JSON.stringify({ ...STORED, version: 2 }),
    expected: FRESH_PROGRESS,
  },
  {
    name: 'wrong position',
    stored: JSON.stringify({ ...STORED, position: 'other' }),
    expected: FRESH_PROGRESS,
  },
  {
    name: 'undecodable moves',
    stored: JSON.stringify({ ...STORED, moves: '!' }),
    expected: FRESH_PROGRESS,
  },
  {
    name: 'invalid JSON',
    stored: '{',
    expected: FRESH_PROGRESS,
  },
])('parses $name', ({ stored, expected }) => {
  expect(parseDailyProgress(POSITION, stored)).toEqual(expected);
});
