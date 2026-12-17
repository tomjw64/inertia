import { useCallback, useEffect, useState } from 'preact/hooks';

export const useSteppedCounter = (initial: number, stepMs: number) => {
  const [{ value, target, steppedAt }, setState] = useState({
    value: initial,
    target: initial,
    steppedAt: -Infinity,
  });

  useEffect(() => {
    if (value >= target) {
      return;
    }
    const timer = setTimeout(
      () =>
        setState((s) =>
          s.value < s.target
            ? { ...s, value: s.value + 1, steppedAt: performance.now() }
            : s,
        ),
      Math.max(0, steppedAt + stepMs - performance.now()),
    );
    return () => clearTimeout(timer);
  }, [value, target, steppedAt, stepMs]);

  const jumpTo = useCallback(
    (n: number) =>
      setState({ value: n, target: n, steppedAt: performance.now() }),
    [],
  );

  const animateTo = useCallback(
    (n: number) =>
      setState((s) =>
        n < s.value
          ? { value: n, target: n, steppedAt: performance.now() }
          : { ...s, target: n },
      ),
    [],
  );

  const stop = useCallback(
    () => setState((s) => ({ ...s, target: s.value })),
    [],
  );

  return { value, isAnimating: value < target, jumpTo, animateTo, stop };
};
