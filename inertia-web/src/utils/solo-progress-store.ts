import { computed, ReadonlySignal, signal } from '@preact/signals';
import { getIsDocumentVisible } from './hooks/use-is-document-visible';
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

export const createSoloProgressStore = (): SoloProgressStore => {
  const dispatch = (event: SoloProgressEvent) => {
    progress.value = reduceSoloProgress(progress.peek(), event, Date.now());
  };

  const handleVisibilityChange = () => {
    if (!getIsDocumentVisible()) {
      dispatch({ type: 'pause' });
    }
  };

  const progress = signal(FRESH_PROGRESS, {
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
