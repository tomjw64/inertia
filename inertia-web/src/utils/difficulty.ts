import { Difficulty } from 'inertia-core';
import { Nullable } from './types';
import { createRangeHook } from './hooks/use-range';

export const DIFFICULTIES = [
  'Easiest',
  'Easy',
  'Medium',
  'Hard',
  'Hardest',
] as const satisfies readonly Difficulty[];

export const parseDifficulty = (difficulty: Nullable<string>) =>
  DIFFICULTIES.find((candidate) => candidate === difficulty);

export const DIFFICULTY_OPTIONS = DIFFICULTIES.map((difficulty) => ({
  text: difficulty,
  value: difficulty,
}));

const useOrderedDifficultyRange = createRangeHook((difficulty: Difficulty) =>
  DIFFICULTIES.indexOf(difficulty),
);

export const useDifficultyRange = (
  initialMin: Difficulty,
  initialMax: Difficulty,
) => {
  const { min, setMin, max, setMax } = useOrderedDifficultyRange(
    initialMin,
    initialMax,
  );

  return {
    minDifficulty: min,
    setMinDifficulty: setMin,
    maxDifficulty: max,
    setMaxDifficulty: setMax,
  };
};
