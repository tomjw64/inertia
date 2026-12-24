import { useComputed, useSignal, useSignalEffect } from '@preact/signals';
import { CheckSolutionResult, Solution, SolutionStep } from 'inertia-core';
import {
  abandonAttempt,
  clearMoves,
  getElapsedMillis,
  move,
  pause,
  Playing,
  recordAttempt,
  resume,
  SoloState,
  start,
} from '../solo-state';
import { getIsDocumentVisible } from './use-is-document-visible';

export const useSoloState = ({ autoStart }: { autoStart: boolean }) => {
  const state = useSignal<SoloState>(
    autoStart && getIsDocumentVisible()
      ? start(Date.now())
      : { type: 'notStarted' },
  );

  const update = (transition: (state: SoloState, now: number) => SoloState) => {
    state.value = transition(state.peek(), Date.now());
  };

  const updatePlaying = (
    transition: (playing: Playing, now: number) => SoloState,
  ) =>
    update((current, now) =>
      current.type === 'playing' ? transition(current, now) : current,
    );

  useSignalEffect(() => {
    const pauseWhenHidden = () => {
      if (!getIsDocumentVisible()) {
        updatePlaying(pause);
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
    play: () =>
      update((current, now) => {
        switch (current.type) {
          case 'notStarted':
            return start(now);
          case 'paused':
            return resume(current, now);
          case 'playing':
          case 'finished':
            return current;
        }
      }),
    move: (step: SolutionStep) =>
      updatePlaying((playing) => move(playing, step)),
    clearMoves: () => updatePlaying(clearMoves),
    abandonAttempt: () => updatePlaying(abandonAttempt),
    recordAttempt: (solution: Solution, outcome: CheckSolutionResult) =>
      update((current, now) =>
        current.type === 'notStarted'
          ? current
          : recordAttempt(current, solution, outcome, now),
      ),
  };
};

export type SoloControls = ReturnType<typeof useSoloState>;
