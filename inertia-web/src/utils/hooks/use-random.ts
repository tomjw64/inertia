import { useCallback, useState } from 'preact/hooks';
import { randomInt } from 'es-toolkit';

export const useRandom = ({ start, end }: { start: number; end: number }) => {
  const getRandom = useCallback(() => randomInt(start, end), [end, start]);
  const [random, setRandom] = useState(getRandom());
  const reset = useCallback(() => {
    setRandom(getRandom());
  }, [getRandom]);
  return { random, reset };
};
