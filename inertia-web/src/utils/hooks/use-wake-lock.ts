import { effect } from '@preact/signals';
import { debounce } from 'es-toolkit';
import { useEffect } from 'preact/hooks';
import { isDocumentVisibleSignal } from './use-is-document-visible';

const IDLE_TIMEOUT_MILLIS = 5 * 60 * 1000;
const INPUT_EVENTS = ['pointerdown', 'keydown'] as const;

const requestWakeLock = async () => {
  try {
    return await navigator.wakeLock.request('screen');
  } catch {
    return undefined;
  }
};

const holdWakeLockUntilIdle = () => {
  let wakeLock: ReturnType<typeof requestWakeLock> | undefined;

  const release = () => {
    void wakeLock?.then((lock) => lock?.release());
    wakeLock = undefined;
  };
  const releaseWhenIdle = debounce(release, IDLE_TIMEOUT_MILLIS);
  const extend = () => {
    wakeLock ??= requestWakeLock();
    releaseWhenIdle();
  };

  extend();
  INPUT_EVENTS.forEach((event) =>
    document.addEventListener(event, extend, { capture: true }),
  );

  return () => {
    INPUT_EVENTS.forEach((event) =>
      document.removeEventListener(event, extend, { capture: true }),
    );
    releaseWhenIdle.cancel();
    release();
  };
};

export const useWakeLock = (active: boolean) => {
  useEffect(() => {
    if (!active) {
      return;
    }
    return effect(() => {
      if (!isDocumentVisibleSignal.value) {
        return;
      }
      return holdWakeLockUntilIdle();
    });
  }, [active]);
};
