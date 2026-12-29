import { ReadonlySignal, signal } from '@preact/signals';

const reducedMotionQuery = window.matchMedia(
  '(prefers-reduced-motion: reduce)',
);
const reducedMotionSignal = signal(reducedMotionQuery.matches);

reducedMotionQuery.addEventListener('change', ({ matches }) => {
  reducedMotionSignal.value = matches;
});

export const prefersReducedMotion: ReadonlySignal<boolean> =
  reducedMotionSignal;
