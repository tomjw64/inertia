export const onPressOutside =
  <E extends Element>(handlePress: (element: E) => void) =>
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
  };
