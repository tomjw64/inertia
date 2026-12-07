import { Difficulty } from 'inertia-core';
import { Nullable } from './types';
import { useRange } from './hooks/use-range';
import { useCallback } from 'preact/hooks';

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

export const useDifficultyRange = (
  initialMin: Difficulty,
  initialMax: Difficulty,
) => {
  const {
    min: minValue,
    setMin: setMinValue,
    max: maxValue,
    setMax: setMaxValue,
  } = useRange(
    DIFFICULTIES.indexOf(initialMin),
    DIFFICULTIES.indexOf(initialMax),
  );

  const setMinDifficulty = useCallback(
    (value: Difficulty) => setMinValue(DIFFICULTIES.indexOf(value)),
    [setMinValue],
  );

  const setMaxDifficulty = useCallback(
    (value: Difficulty) => setMaxValue(DIFFICULTIES.indexOf(value)),
    [setMaxValue],
  );

  return {
    minDifficulty: DIFFICULTIES[minValue]!,
    setMinDifficulty,
    maxDifficulty: DIFFICULTIES[maxValue]!,
    setMaxDifficulty,
  };
};
