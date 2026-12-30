import { useCallback } from 'preact/hooks';

export const usePressOutside = <E extends Element>(
  handlePress: (element: E) => void,
) =>
  useCallback(
    (element: E | null) => {
      if (element == null) {
        return;
      }
      const listener = (event: PointerEvent) => {
        if (!event.composedPath().includes(element)) {
          handlePress(element);
        }
      };
      document.addEventListener('pointerdown', listener);
      return () => document.removeEventListener('pointerdown', listener);
    },
    [handlePress],
  );
