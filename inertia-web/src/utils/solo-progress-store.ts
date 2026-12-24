import { CheckSolutionResult, Solution, SolutionStep } from 'inertia-core';
import { computed, ReadonlySignal, signal } from '@preact/signals';
import { getIsDocumentVisible } from './hooks/use-is-document-visible';
import {
  abandonAttempt,
  clearMoves,
  getElapsedMillis,
  move,
  pause,
  Playing,
  recordAttempt,
  resume,
  SoloProgress,
  start,
} from './solo-progress';

export type SoloProgressStore = {
  progress: ReadonlySignal<SoloProgress>;
  timeMillis: ReadonlySignal<number>;
  play: () => void;
  move: (step: SolutionStep) => void;
  clearMoves: () => void;
  abandonAttempt: () => void;
  recordAttempt: (solution: Solution, outcome: CheckSolutionResult) => void;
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
  const update = (
    transition: (progress: SoloProgress, now: number) => SoloProgress,
  ) => {
    progress.value = transition(progress.peek(), Date.now());
  };

  const updatePlaying = (
    transition: (playing: Playing, now: number) => SoloProgress,
  ) =>
    update((current, now) =>
      current.type === 'playing' ? transition(current, now) : current,
    );

  const pauseWhenHidden = () => {
    if (!getIsDocumentVisible()) {
      updatePlaying(pause);
    }
  };

  const progress = signal<SoloProgress>(
    { type: 'notStarted' },
    {
      watched: () =>
        document.addEventListener('visibilitychange', pauseWhenHidden),
      unwatched: () =>
        document.removeEventListener('visibilitychange', pauseWhenHidden),
    },
  );

  const now = createClock();
  const timeMillis = computed(() => {
    const current = progress.value;
    return getElapsedMillis(
      current,
      current.type === 'playing' ? now.value : 0,
    );
  });

  return {
    progress,
    timeMillis,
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
    move: (step) => updatePlaying((playing) => move(playing, step)),
    clearMoves: () => updatePlaying(clearMoves),
    abandonAttempt: () => updatePlaying(abandonAttempt),
    recordAttempt: (solution, outcome) =>
      update((current, now) =>
        current.type === 'notStarted'
          ? current
          : recordAttempt(current, solution, outcome, now),
      ),
  };
};
