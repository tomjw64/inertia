import { useComputed, useSignal, useSignalEffect } from '@preact/signals';
import { CheckSolutionResult, Solution, SolutionStep } from 'inertia-core';
import {
  abandonAttempt,
  clearMoves,
  getElapsedMillis,
  move,
  NOT_STARTED,
  pause,
  play,
  recordAttempt,
  SoloState,
} from '../solo-state';
import { getIsDocumentVisible } from './use-is-document-visible';

export const useSoloState = ({ autoStart }: { autoStart: boolean }) => {
  const state = useSignal<SoloState>(
    autoStart && getIsDocumentVisible()
      ? play(NOT_STARTED, Date.now())
      : NOT_STARTED,
  );

  const update = (transition: (state: SoloState, now: number) => SoloState) => {
    state.value = transition(state.peek(), Date.now());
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
  const isPlaying = useComputed(() => state.value.type === 'playing');
  useSignalEffect(() => {
    if (!isPlaying.value) {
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

  return {
    state,
    timeMillis: useComputed(() => getElapsedMillis(state.value, now.value)),
    play: () => update(play),
    move: (step: SolutionStep) => update((current) => move(current, step)),
    clearMoves: () => update(clearMoves),
    abandonAttempt: () => update(abandonAttempt),
    recordAttempt: (solution: Solution, outcome: CheckSolutionResult) =>
      update((current, now) => recordAttempt(current, solution, outcome, now)),
  };
};

export type SoloControls = ReturnType<typeof useSoloState>;
