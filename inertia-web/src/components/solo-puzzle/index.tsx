import { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { FlexCenter } from '../flex-center';
import { PlayableBoard } from '../playable-board';
import { ActorFormation } from '../space-layer';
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
  abandonAttempt,
  clearMoves,
  Finished,
  getElapsedMillis,
  move,
  NOT_STARTED,
  pause,
  play,
  Playing,
  recordAttempt,
  SoloAttempt,
  SoloState,
} from '../../utils/solo-state';
import {
  SoloSession,
  useSoloSession,
} from '../../utils/hooks/use-solo-session';
import { useWakeLock } from '../../utils/hooks/use-wake-lock';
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

type ShareHeading = { title: string; subtitle?: string };

const ResultsModal = ({
  title,
  share,
  attempts,
  actions,
  onViewAttempts,
  onClose,
}: {
  title: string;
  share: ShareHeading;
  attempts: SoloAttempt[];
  actions?: ComponentChildren;
  onViewAttempts: () => void;
  onClose: () => void;
}) => {
  const copiedPopupElement = useRef<HTMLDivElement>(null);
  const popup = usePopup();
  const shareableResultLines = [
    `${ASTRONAUT} ${share.title}`,
    ...(share.subtitle == null ? [] : [`${STAR} ${share.subtitle}`]),
    '',
    ...attempts.map(attemptToShareableLine),
  ];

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

type SoloPuzzleProps = {
  title: string;
  resultsTitle?: string;
  explorerName?: string;
  share: ShareHeading;
  panelActions?: ComponentChildren;
  resultsActions?: ComponentChildren;
  initialPosition: Position;
  checkSolution: (solution: Solution) => Promise<CheckSolutionResult>;
  revealedSolutions?: NamedSolution[];
};

const UNSTARTED_TIME = signal(0);
const UNSTARTED_STATS = { moves: [], attempts: [] };
const LOADING_POSITION = defaultPosition();

const getStats = (state: SoloState) => {
  if (state.type === 'notStarted') {
    return UNSTARTED_STATS;
  }
  return state;
};

const SoloPanel = ({
  title,
  state,
  timeMillis,
  children,
}: {
  title: string;
  state: SoloState;
  timeMillis: ReadonlySignal<number>;
  children: ComponentChildren;
}) => {
  const { moves, attempts } = getStats(state);
  return (
    <ThemedPanel>
      <FlexCenter column>
        <PanelTitle>{title}</PanelTitle>
        <Divider />
        <SolveStats
          time={timeMillis}
          paused={state.type !== 'playing'}
          moves={moves.length}
          best={getBestMoves(attempts)}
          tries={attempts.length}
        />
        <div className={style.progress}>
          <Meter {...SOLVE_PROGRESS_METERS[getSolveProgress(attempts)]} />
        </div>
        <Divider />
        <FlexCenter wrap>{children}</FlexCenter>
      </FlexCenter>
    </ThemedPanel>
  );
};

const FORMATIONS: Record<SoloState['type'], ActorFormation> = {
  notStarted: 'lineup',
  paused: 'adrift',
  playing: 'squares',
  finished: 'squares',
};

export const LoadingSoloPuzzle = ({ title }: { title: string }) => (
  <FlexCenter wrap>
    <SoloPanel title={title} state={NOT_STARTED} timeMillis={UNSTARTED_TIME}>
      <ThemedButton disabled>Start</ThemedButton>
    </SoloPanel>
    <PlayableBoard position={LOADING_POSITION} formation="lineup" />
  </FlexCenter>
);

type SoloControlsProps = {
  session: SoloSession;
  isSolution: boolean;
  onOpenResults: () => void;
  panelActions?: ComponentChildren;
};

const ActiveSoloControls = ({
  session,
  isSolution,
  onOpenResults,
  panelActions,
  state,
}: SoloControlsProps & { state: Playing | Finished }) => {
  const { moves, attempts } = state;
  const isFinished = state.type === 'finished';

  const resetButton = useRef<HTMLDivElement>(null);
  const emphasizeReset = () => shake(resetButton.current);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isSolution && !isFinished) {
      interval = setInterval(emphasizeReset, 2000);
    }
    return () => clearInterval(interval);
  }, [isFinished, isSolution]);

  return (
    <>
      <ThemedButton disabled={isFinished} onClick={() => session.update(pause)}>
        Pause
      </ThemedButton>
      <div ref={resetButton}>
        <ThemedButton
          disabled={moves.length === 0 || isFinished}
          onClick={() =>
            session.update(isSolution ? clearMoves : abandonAttempt)
          }
        >
          Reset
        </ThemedButton>
      </div>
      <ThemedButton disabled={attempts.length === 0} onClick={onOpenResults}>
        Results
      </ThemedButton>
      {panelActions}
    </>
  );
};

const SoloControls = (props: SoloControlsProps) => {
  const { session, panelActions } = props;
  const state = session.state.value;

  if (state.type === 'notStarted') {
    return (
      <ThemedButton onClick={() => session.update(play)}>Start</ThemedButton>
    );
  }

  if (state.type === 'paused') {
    return (
      <>
        <ThemedButton onClick={() => session.update(play)}>Resume</ThemedButton>
        {panelActions}
      </>
    );
  }

  return <ActiveSoloControls {...props} state={state} />;
};

type SoloPuzzleViewProps = {
  title: string;
  panelActions?: ComponentChildren;
  initialPosition: Position;
  checkSolution: (solution: Solution) => Promise<CheckSolutionResult>;
  session: SoloSession;
  onOpenResults: () => void;
};

const SoloPuzzleView = ({
  title,
  panelActions,
  initialPosition,
  checkSolution,
  session,
  onOpenResults,
}: SoloPuzzleViewProps) => {
  const state = session.state.value;
  const { moves } = getStats(state);

  const position = {
    ...initialPosition,
    actor_squares: apply_solution(initialPosition, moves),
  };
  const isSolution = is_solution(initialPosition, moves);

  const onMoveActor = (step: SolutionStep) => {
    const updated = session.update(move(step));
    if (
      updated.type !== 'playing' ||
      !is_solution(initialPosition, updated.moves)
    ) {
      return;
    }
    const solution = updated.moves;
    const timeMillis = getElapsedMillis(updated, Date.now());
    checkSolution(solution)
      .then((outcome) => {
        const { type } = session.update(
          recordAttempt({ timeMillis, outcome, solution }),
        );
        if (type === 'finished') {
          onOpenResults();
        }
      })
      .catch((err) => console.log(err));
  };

  return (
    <FlexCenter wrap>
      <SoloPanel title={title} state={state} timeMillis={session.timeMillis}>
        <SoloControls
          session={session}
          isSolution={isSolution}
          onOpenResults={onOpenResults}
          panelActions={panelActions}
        />
      </SoloPanel>
      <PlayableBoard
        position={position}
        interactive={state.type === 'playing' && !isSolution}
        onMoveActor={onMoveActor}
        formation={FORMATIONS[state.type]}
      />
    </FlexCenter>
  );
};

export const SoloPuzzle = ({
  autoStart = false,
  title,
  resultsTitle = 'Results',
  explorerName = title,
  share,
  panelActions,
  resultsActions,
  initialPosition,
  checkSolution,
  revealedSolutions = [],
}: SoloPuzzleProps & { autoStart?: boolean }) => {
  const session = useSoloSession({ autoStart });
  useWakeLock(session.state.value.type === 'playing');
  const { attempts } = getStats(session.state.value);
  const [isResultsOpen, setIsResultsOpen] = useState(false);
  const openResults = () => {
    session.update(pause);
    setIsResultsOpen(true);
  };

  return (
    <>
      <SoloPuzzleView
        title={title}
        panelActions={panelActions}
        initialPosition={initialPosition}
        checkSolution={checkSolution}
        session={session}
        onOpenResults={openResults}
      />
      <RenderWhen when={isResultsOpen}>
        <ResultsModal
          title={resultsTitle}
          share={share}
          attempts={attempts}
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
