import { signal } from '@preact/signals';

const reducedMotionQuery = window.matchMedia(
  '(prefers-reduced-motion: reduce)',
);
const reducedMotionSignal = signal(reducedMotionQuery.matches);

reducedMotionQuery.addEventListener('change', ({ matches }) => {
  reducedMotionSignal.value = matches;
});

export const getPrefersReducedMotion = () => reducedMotionQuery.matches;

export const usePrefersReducedMotion = () => reducedMotionSignal.value;
