import { Difficulty, DifficultyBounds } from 'inertia-core';
import { useLocation } from 'preact-iso';
import { useMemo } from 'preact/hooks';
import { Nullable } from './types';
import { createRangeHook } from './hooks/use-range';

const DIFFICULTY_RANKS = {
  Easiest: 0,
  Easy: 1,
  Medium: 2,
  Hard: 3,
  Hardest: 4,
} as const satisfies Record<Difficulty, number>;

export const DIFFICULTIES = (
  Object.keys(DIFFICULTY_RANKS) as Difficulty[]
).toSorted((a, b) => DIFFICULTY_RANKS[a] - DIFFICULTY_RANKS[b]);

export const parseDifficulty = (difficulty: Nullable<string>) =>
  DIFFICULTIES.find((candidate) => candidate === difficulty);

export const useUrlDifficultyBounds = (): DifficultyBounds => {
  const { query } = useLocation();
  const { minDifficulty, maxDifficulty } = query;
  return useMemo(
    () => ({
      min_difficulty: parseDifficulty(minDifficulty) ?? null,
      max_difficulty: parseDifficulty(maxDifficulty) ?? null,
    }),
    [minDifficulty, maxDifficulty],
  );
};

export const DIFFICULTY_OPTIONS = DIFFICULTIES.map((difficulty) => ({
  text: difficulty,
  value: difficulty,
}));

const useOrderedDifficultyRange = createRangeHook(
  (difficulty: Difficulty) => DIFFICULTY_RANKS[difficulty],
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
