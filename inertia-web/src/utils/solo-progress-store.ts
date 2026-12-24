import { computed, ReadonlySignal, signal } from '@preact/signals';
import {
  FRESH_PROGRESS,
  getElapsedMillis,
  reduceSoloProgress,
  SoloProgress,
  SoloProgressEvent,
} from './solo-progress';

export type SoloProgressStorage = {
  load: () => SoloProgress | undefined;
  save: (progress: SoloProgress) => void;
  subscribe: (onChange: (progress: SoloProgress) => void) => () => void;
};

export type SoloProgressStore = {
  progress: ReadonlySignal<SoloProgress>;
  timeMillis: ReadonlySignal<number>;
  dispatch: (event: SoloProgressEvent) => void;
};

const IN_MEMORY_STORAGE: SoloProgressStorage = {
  load: () => undefined,
  save: () => {},
  subscribe: () => () => {},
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

const isDocumentVisible = () => document.visibilityState === 'visible';

export const createSoloProgressStore = ({
  storage = IN_MEMORY_STORAGE,
  initialProgress = FRESH_PROGRESS,
}: {
  storage?: SoloProgressStorage;
  initialProgress?: SoloProgress;
} = {}): SoloProgressStore => {
  const dispatch = (event: SoloProgressEvent) => {
    const current = storage.load() ?? progress.peek();
    const next = reduceSoloProgress(current, event, Date.now());
    if (next !== current) {
      storage.save(next);
    }
    progress.value = next;
  };

  const dispatchVisibility = () =>
    dispatch({ type: isDocumentVisible() ? 'visible' : 'hidden' });

  const handleStorageChange = (changed: SoloProgress) => {
    progress.value = changed;
    if (isDocumentVisible()) {
      dispatch({ type: 'visible' });
    }
  };

  let unsubscribe = () => {};

  // The puzzle counts as visible only while a component renders its progress,
  // so navigating to another route pauses the timer like hiding the tab does.
  const progress = signal(storage.load() ?? initialProgress, {
    watched: () => {
      unsubscribe = storage.subscribe(handleStorageChange);
      document.addEventListener('visibilitychange', dispatchVisibility);
      if (isDocumentVisible()) {
        dispatch({ type: 'visible' });
      }
    },
    unwatched: () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', dispatchVisibility);
      dispatch({ type: 'hidden' });
    },
  });

  const now = createClock();
  const timeMillis = computed(() => {
    const { timer } = progress.value;
    return getElapsedMillis(timer, timer.state === 'running' ? now.value : 0);
  });

  return { progress, timeMillis, dispatch };
};
