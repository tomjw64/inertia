import { computed, ReadonlySignal, signal } from '@preact/signals';
import {
  FRESH_PROGRESS,
  getElapsedMillis,
  reduceSoloProgress,
  SoloProgress,
  SoloProgressEvent,
} from './solo-progress';

export type SoloProgressStore = {
  progress: ReadonlySignal<SoloProgress>;
  timeMillis: ReadonlySignal<number>;
  dispatch: (event: SoloProgressEvent) => void;
};

const createClock = () => {
  let frame: number;
  const now = signal(Date.now(), {
    watched: () => {
      const tick = () => {
        now.value = Date.now();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    },
    unwatched: () => cancelAnimationFrame(frame),
  });
  return now;
};

export const isDocumentVisible = () => document.visibilityState === 'visible';

export const createSoloProgressStore = (
  initialProgress: SoloProgress = FRESH_PROGRESS,
): SoloProgressStore => {
  const dispatch = (event: SoloProgressEvent) => {
    progress.value = reduceSoloProgress(progress.peek(), event, Date.now());
  };

  const handleVisibilityChange = () => {
    if (!isDocumentVisible()) {
      dispatch({ type: 'pause' });
    }
  };

  const progress = signal(initialProgress, {
    watched: () =>
      document.addEventListener('visibilitychange', handleVisibilityChange),
    unwatched: () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange),
  });

  const now = createClock();
  const timeMillis = computed(() => {
    const { timer } = progress.value;
    return getElapsedMillis(timer, timer.state === 'running' ? now.value : 0);
  });

  return { progress, timeMillis, dispatch };
};
