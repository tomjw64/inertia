import {
  ReadonlySignal,
  useComputed,
  useSignal,
  useSignalEffect,
} from '@preact/signals';
import {
  getElapsedMillis,
  NOT_STARTED,
  pause,
  play,
  SoloState,
  SoloTransition,
} from '../solo-state';
import { getIsDocumentVisible } from './use-is-document-visible';

export type SoloControls = {
  state: ReadonlySignal<SoloState>;
  timeMillis: ReadonlySignal<number>;
  update: (transition: SoloTransition) => SoloState;
};

export const useSoloState = ({
  autoStart,
}: {
  autoStart: boolean;
}): SoloControls => {
  const state = useSignal<SoloState>(
    autoStart && getIsDocumentVisible()
      ? play(NOT_STARTED, Date.now())
      : NOT_STARTED,
  );

  const update = (transition: SoloTransition) => {
    const updated = transition(state.peek(), Date.now());
    state.value = updated;
    return updated;
  };

  useSignalEffect(() => {
    const pauseWhenHidden = () => {
      if (!getIsDocumentVisible()) {
        update(pause);
      }
    };
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () =>
      document.removeEventListener('visibilitychange', pauseWhenHidden);
  });

  const now = useSignal(Date.now());
  useSignalEffect(() => {
    if (state.value.type !== 'playing') {
      return;
    }
    let frame: number;
    const tick = () => {
      now.value = Date.now();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  });

  const timeMillis = useComputed(() =>
    getElapsedMillis(state.value, now.value),
  );

  return { state, timeMillis, update };
};
