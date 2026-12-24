import { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { FlexCenter } from '../flex-center';
import { PlayableBoard } from '../playable-board';
import { ThemedPanel } from '../themed-panel';
import {
  apply_solution,
  CheckSolutionResult,
  is_solution,
  Position,
  Solution,
  SolutionStep,
} from 'inertia-core';
import { RenderWhen } from '../utils/RenderWhen';
import { PanelTitle } from '../panel-title';
import { Divider } from '../divider';
import { ThemedButton } from '../themed-form';
import { Inset } from '../inset';
import { CHECK_SOLUTION_RESULTS } from '../../utils/check-solution-result';
import { mmssccFormat } from '../../utils/time';
import {
  isFinished as getIsFinished,
  isFinishingOutcome,
  FRESH_PROGRESS,
  SoloAttempt,
  SoloProgress,
} from '../../utils/solo-progress';
import { SoloProgressStore } from '../../utils/solo-progress-store';
import style from './style.module.scss';
import { SolveStats } from '../solve-stats';
import { minBy } from 'es-toolkit';
import { usePopup } from '../../utils/popup';
import { Popup } from '../popup';
import { shake } from '../../animations/shake';
import { Modal } from '../modal';
import { getBoardExplorerUrl } from '../../utils/url-params';
import { NamedSolution } from '../../types';
import { Meter, MeterProps } from '../meter';
import { ReadonlySignal, signal } from '@preact/signals';
import { defaultPosition } from '../../utils/board';

const RED_CIRCLE = '\u{1F534}';
const YELLOW_CIRCLE = '\u{1F7E1}';
const GREEN_CIRCLE = '\u{1F7E2}';
const QUESTION_MARK = '\u{2753}';
const STAR = '\u{2B50}';
const ASTRONAUT = '\u{1F9D1}\u{200D}\u{1F680}';
const LINK = '\u{1F517}';

const CHECK_SOLUTION_RESULT_TO_EMOJI = {
  [CHECK_SOLUTION_RESULTS.NotASolution]: RED_CIRCLE,
  [CHECK_SOLUTION_RESULTS.InferiorSolution]: YELLOW_CIRCLE,
  [CHECK_SOLUTION_RESULTS.ComparableSolution]: GREEN_CIRCLE,
  [CHECK_SOLUTION_RESULTS.SuperiorSolution]: QUESTION_MARK,
};

type SolveProgress = 'unsolved' | 'solved' | 'optimal' | 'ace' | 'superior';

const PROGRESS_LABELS = ['Unsolved', 'Solved', 'Optimal'];
const ACE_PROGRESS_LABELS = ['Unsolved', 'Solved', 'Ace!'];
const SUPERIOR_PROGRESS_LABELS = ['Unsolved', 'Solved', '???'];

const SOLVE_PROGRESS_METERS: Record<SolveProgress, MeterProps> = {
  unsolved: { labels: PROGRESS_LABELS, level: 0, tone: 'muted' },
  solved: { labels: PROGRESS_LABELS, level: 1, tone: 'yellow' },
  optimal: { labels: PROGRESS_LABELS, level: 2, tone: 'green' },
  ace: { labels: ACE_PROGRESS_LABELS, level: 2, tone: 'blue' },
  superior: { labels: SUPERIOR_PROGRESS_LABELS, level: 2, tone: 'red' },
};

const getSolveProgress = (attempts: SoloAttempt[]): SolveProgress => {
  const outcomes = attempts.map((attempt) => attempt.outcome);
  if (outcomes.includes(CHECK_SOLUTION_RESULTS.SuperiorSolution)) {
    return 'superior';
  }
  if (
    outcomes.length === 1 &&
    outcomes[0] === CHECK_SOLUTION_RESULTS.ComparableSolution
  ) {
    return 'ace';
  }
  if (outcomes.includes(CHECK_SOLUTION_RESULTS.ComparableSolution)) {
    return 'optimal';
  }
  if (outcomes.includes(CHECK_SOLUTION_RESULTS.InferiorSolution)) {
    return 'solved';
  }
  return 'unsolved';
};

const getBestMoves = (attempts: SoloAttempt[]) =>
  minBy(
    attempts.filter(
      (attempt) => attempt.outcome !== CHECK_SOLUTION_RESULTS.NotASolution,
    ),
    (attempt) => attempt.solution.length,
  )?.solution.length;

const attemptToShareableLine = (attempt: SoloAttempt) => {
  return `${CHECK_SOLUTION_RESULT_TO_EMOJI[attempt.outcome]} ${mmssccFormat(attempt.timeMillis)}`;
};

const attemptToNamedSolution = (attempt: SoloAttempt) => ({
  name: attemptToShareableLine(attempt),
  solution: attempt.solution,
});

const ResultsModal = ({
  title,
  shareableResultLines,
  actions,
  onViewAttempts,
  onClose,
}: {
  title: string;
  shareableResultLines: string[];
  actions?: ComponentChildren;
  onViewAttempts: () => void;
  onClose: () => void;
}) => {
  const copiedPopupElement = useRef<HTMLDivElement>(null);
  const popup = usePopup();

  return (
    <Modal onClose={onClose}>
      <ThemedPanel>
        <FlexCenter column>
          <PanelTitle>{title}</PanelTitle>
          <Divider />
          <Inset>
            <pre className={style.shareableResults}>
              {shareableResultLines.join('\n')}
            </pre>
          </Inset>
          <p className={style.legend}>
            {RED_CIRCLE} No solution {YELLOW_CIRCLE} Solved {GREEN_CIRCLE}{' '}
            Optimal
          </p>
          <Divider />
          <FlexCenter wrap>
            <div>
              <ThemedButton
                onClick={() => {
                  navigator.clipboard
                    .writeText(
                      [
                        ...shareableResultLines,
                        '',
                        `${LINK} ${window.location.href}`,
                      ].join('\n'),
                    )
                    .then(() => popup(copiedPopupElement.current))
                    .catch((e) => {
                      throw new Error('Failed to write to clipboard: ', e);
                    });
                }}
              >
                Copy
              </ThemedButton>
              <Popup ref={copiedPopupElement}>
                Results copied to clipboard!
              </Popup>
            </div>
            <ThemedButton onClick={onViewAttempts}>View Attempts</ThemedButton>
            {actions}
            <ThemedButton onClick={onClose}>Close</ThemedButton>
          </FlexCenter>
        </FlexCenter>
      </ThemedPanel>
    </Modal>
  );
};

export type SoloPuzzleProps = {
  title: string;
  resultsTitle?: string;
  explorerName?: string;
  share: { title: string; subtitle?: string };
  panelActions?: ComponentChildren;
  resultsActions?: ComponentChildren;
  initialPosition: Position;
  store: SoloProgressStore;
  checkSolution: (solution: Solution) => Promise<CheckSolutionResult>;
  revealedSolutions?: NamedSolution[];
};

const UNSTARTED_TIME = signal(0);
const HIDDEN_POSITION = defaultPosition();

export const IdleSoloPuzzle = ({
  title,
  panelActions,
  progress = FRESH_PROGRESS,
  timeMillis = UNSTARTED_TIME,
  onPlay,
}: {
  title: string;
  panelActions?: ComponentChildren;
  progress?: SoloProgress;
  timeMillis?: ReadonlySignal<number>;
  onPlay?: () => void;
}) => {
  const { moves, attempts, timer } = progress;
  return (
    <FlexCenter wrap>
      <ThemedPanel>
        <FlexCenter column>
          <PanelTitle>{title}</PanelTitle>
          <Divider />
          <SolveStats
            time={timeMillis}
            paused
            moves={moves.length}
            best={getBestMoves(attempts)}
            tries={attempts.length}
          />
          <div className={style.progress}>
            <Meter {...SOLVE_PROGRESS_METERS[getSolveProgress(attempts)]} />
          </div>
          <Divider />
          <FlexCenter>
            <ThemedButton disabled={onPlay == null} onClick={onPlay}>
              {timer.state === 'notStarted' ? 'Start' : 'Resume'}
            </ThemedButton>
            {panelActions}
          </FlexCenter>
        </FlexCenter>
      </ThemedPanel>
      <PlayableBoard position={HIDDEN_POSITION} />
    </FlexCenter>
  );
};

const ActiveSoloPuzzle = ({
  title,
  resultsTitle = 'Results',
  explorerName = title,
  share,
  panelActions,
  resultsActions,
  initialPosition,
  store,
  checkSolution,
  revealedSolutions = [],
}: SoloPuzzleProps) => {
  const { timeMillis, dispatch } = store;
  const progress = store.progress.value;
  const { moves, attempts, timer } = progress;
  const isFinished = getIsFinished(progress);

  const [isResultsOpen, setIsResultsOpen] = useState(false);

  const resetButton = useRef<HTMLDivElement>(null);
  const emphasizeReset = () => shake(resetButton.current);

  const position = {
    ...initialPosition,
    actor_squares: apply_solution(initialPosition, moves),
  };
  const isSolution = is_solution(initialPosition, moves);
  const shareableResultLines = [
    `${ASTRONAUT} ${share.title}`,
    ...(share.subtitle == null ? [] : [`${STAR} ${share.subtitle}`]),
    '',
    ...attempts.map(attemptToShareableLine),
  ];

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isSolution && !isFinished) {
      interval = setInterval(emphasizeReset, 2000);
    }
    return () => clearInterval(interval);
  }, [isFinished, isSolution]);

  const onMoveActor = (step: SolutionStep) => {
    dispatch({ type: 'move', step });
    const solution = store.progress.peek().moves;
    if (!is_solution(initialPosition, solution)) {
      return;
    }
    checkSolution(solution)
      .then((outcome) => {
        if (isFinishingOutcome(outcome)) {
          setIsResultsOpen(true);
        }
        dispatch({ type: 'attemptChecked', solution, outcome });
      })
      .catch((err) => console.log(err));
  };

  const handleReset = () => {
    if (!isSolution) {
      dispatch({
        type: 'attemptChecked',
        solution: moves,
        outcome: CHECK_SOLUTION_RESULTS.NotASolution,
      });
    }
    dispatch({ type: 'reset' });
  };

  return (
    <>
      <FlexCenter wrap>
        <ThemedPanel>
          <FlexCenter column>
            <PanelTitle>{title}</PanelTitle>
            <Divider />
            <SolveStats
              time={timeMillis}
              paused={timer.state === 'paused'}
              moves={moves.length}
              best={getBestMoves(attempts)}
              tries={attempts.length}
            />
            <div className={style.progress}>
              <Meter {...SOLVE_PROGRESS_METERS[getSolveProgress(attempts)]} />
            </div>
            <Divider />
            <FlexCenter>
              <div ref={resetButton}>
                <ThemedButton
                  disabled={moves.length === 0 || isFinished}
                  onClick={handleReset}
                >
                  Reset
                </ThemedButton>
              </div>
              <ThemedButton
                disabled={attempts.length === 0}
                onClick={() => setIsResultsOpen(true)}
              >
                Results
              </ThemedButton>
              {panelActions}
            </FlexCenter>
          </FlexCenter>
        </ThemedPanel>
        <PlayableBoard
          position={position}
          interactive={!isSolution}
          onMoveActor={onMoveActor}
        />
      </FlexCenter>
      <RenderWhen when={isResultsOpen}>
        <ResultsModal
          title={resultsTitle}
          shareableResultLines={shareableResultLines}
          actions={resultsActions}
          onViewAttempts={() =>
            window.open(
              getBoardExplorerUrl(
                { name: explorerName, position: initialPosition },
                [...attempts.map(attemptToNamedSolution), ...revealedSolutions],
              ),
              '_blank',
            )
          }
          onClose={() => setIsResultsOpen(false)}
        />
      </RenderWhen>
    </>
  );
};

export const SoloPuzzle = (props: SoloPuzzleProps) => {
  const { title, panelActions, store } = props;
  const progress = store.progress.value;

  if (progress.timer.state !== 'running' && !getIsFinished(progress)) {
    return (
      <IdleSoloPuzzle
        title={title}
        panelActions={panelActions}
        progress={progress}
        timeMillis={store.timeMillis}
        onPlay={() => store.dispatch({ type: 'play' })}
      />
    );
  }

  return <ActiveSoloPuzzle {...props} />;
};
