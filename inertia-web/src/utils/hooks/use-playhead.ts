import { useCallback, useEffect, useState } from 'preact/hooks';

export const usePlayhead = (initial: number, stepMs: number) => {
  const [state, setState] = useState({
    position: initial,
    target: initial,
    changedAt: -Infinity,
  });
  const { position, target, changedAt } = state;

  useEffect(() => {
    if (position >= target) {
      return;
    }
    const timer = setTimeout(
      () =>
        setState((s) =>
          s === state
            ? { ...s, position: s.position + 1, changedAt: performance.now() }
            : s,
        ),
      Math.max(0, changedAt + stepMs - performance.now()),
    );
    return () => clearTimeout(timer);
  }, [state, position, target, changedAt, stepMs]);

  const seek = useCallback(
    (n: number) =>
      setState({ position: n, target: n, changedAt: performance.now() }),
    [],
  );

  const playTo = useCallback(
    (n: number) =>
      setState((s) =>
        n < s.position
          ? { position: n, target: n, changedAt: performance.now() }
          : { ...s, target: n },
      ),
    [],
  );

  const pause = useCallback(
    () => setState((s) => ({ ...s, target: s.position })),
    [],
  );

  return { position, isPlaying: position < target, seek, playTo, pause };
};
