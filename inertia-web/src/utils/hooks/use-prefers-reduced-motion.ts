import { signal } from '@preact/signals';

const reducedMotionQuery = window.matchMedia(
  '(prefers-reduced-motion: reduce)',
);
export const reducedMotionSignal = signal(reducedMotionQuery.matches);

reducedMotionQuery.addEventListener('change', ({ matches }) => {
  reducedMotionSignal.value = matches;
});

export const usePrefersReducedMotion = () => reducedMotionSignal.value;
