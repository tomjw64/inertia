import { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

export const useLazyRef = <T>(supplier: () => T) => {
  const ref = useRef<T>(null);
  ref.current ??= supplier();
  return ref as RefObject<T>;
};

export const useLazyEffectRef = <T>(supplier: () => T) => {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    ref.current ??= supplier();
    // Supplier should only ever be called on the first render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
};
