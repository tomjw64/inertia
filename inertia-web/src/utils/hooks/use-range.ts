import { useCallback, useState } from 'preact/hooks';

type Range<T> = { min: T; max: T };

export const createRangeHook =
  <T>(getKey: (value: T) => number) =>
  (initialMin: T, initialMax: T) => {
    const [range, setRange] = useState<Range<T>>({
      min: initialMin,
      max: initialMax,
    });

    const setMin = useCallback(
      (min: T) =>
        setRange(({ max }) => ({
          min,
          max: getKey(min) > getKey(max) ? min : max,
        })),
      [],
    );

    const setMax = useCallback(
      (max: T) =>
        setRange(({ min }) => ({
          min: getKey(max) < getKey(min) ? max : min,
          max,
        })),
      [],
    );

    return { min: range.min, setMin, max: range.max, setMax };
  };
