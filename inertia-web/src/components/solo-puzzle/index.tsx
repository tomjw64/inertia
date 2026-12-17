import { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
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
import { useStopwatch } from '../../utils/hooks/use-stopwatch';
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
import { signal } from '@preact/signals';
import { defaultPosition } from '../../utils/board';

type SolveResult = {
  time: number;
  outcome: CheckSolutionResult;
  solution: Solution;
};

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

const FINISHING_OUTCOMES: CheckSolutionResult[] = [
  CHECK_SOLUTION_RESULTS.ComparableSolution,
  CHECK_SOLUTION_RESULTS.SuperiorSolution,
];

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

const getSolveProgress = (results: SolveResult[]): SolveProgress => {
  const outcomes = results.map((result) => result.outcome);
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

const resultToShareableLine = (result: SolveResult) => {
  return `${CHECK_SOLUTION_RESULT_TO_EMOJI[result.outcome]} ${mmssccFormat(result.time)}`;
};

const resultToNamedSolution = (result: SolveResult) => ({
  name: resultToShareableLine(result),
  solution: result.solution,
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

type SoloPuzzleProps = {
  title: string;
  resultsTitle?: string;
  explorerName?: string;
  share: { title: string; subtitle?: string };
  panelActions?: ComponentChildren;
  resultsActions?: ComponentChildren;
  initialPosition: Position;
  checkSolution: (solution: Solution) => Promise<CheckSolutionResult>;
  revealedSolutions?: NamedSolution[];
};

const UNSTARTED_TIME = signal(0);
const UNSTARTED_POSITION = defaultPosition();

export const UnstartedSoloPuzzle = ({
  title,
  panelActions,
  onStart,
}: {
  title: string;
  panelActions?: ComponentChildren;
  onStart?: () => void;
}) => (
  <FlexCenter wrap>
    <ThemedPanel>
      <FlexCenter column>
        <PanelTitle>{title}</PanelTitle>
        <Divider />
        <SolveStats time={UNSTARTED_TIME} paused moves={0} tries={0} />
        <div className={style.progress}>
          <Meter {...SOLVE_PROGRESS_METERS.unsolved} />
        </div>
        <Divider />
        <FlexCenter>
          <ThemedButton disabled={onStart == null} onClick={onStart}>
            Start
          </ThemedButton>
          {panelActions}
        </FlexCenter>
      </FlexCenter>
    </ThemedPanel>
    <PlayableBoard position={UNSTARTED_POSITION} />
  </FlexCenter>
);

const StartedSoloPuzzle = ({
  title,
  resultsTitle = 'Results',
  explorerName = title,
  share,
  panelActions,
  resultsActions,
  initialPosition,
  checkSolution,
  revealedSolutions = [],
}: SoloPuzzleProps) => {
  const [solution, setSolution] = useState<Solution>([]);
  const [results, setResults] = useState<SolveResult[]>([]);
  const isFinished = results.some((result) =>
    FINISHING_OUTCOMES.includes(result.outcome),
  );
  const { timeMillis } = useStopwatch({ paused: isFinished });

  const [isResultsOpen, setIsResultsOpen] = useState(false);

  const resetButton = useRef<HTMLDivElement>(null);
  const emphasizeReset = () => shake(resetButton.current);

  const actorSquares = apply_solution(initialPosition, solution);
  const isSolution = is_solution(initialPosition, solution);
  const bestMoves = minBy(
    results.filter(
      (result) => result.outcome !== CHECK_SOLUTION_RESULTS.NotASolution,
    ),
    (result) => result.solution.length,
  )?.solution.length;
  const shareableResultLines = [
    `${ASTRONAUT} ${share.title}`,
    ...(share.subtitle == null ? [] : [`${STAR} ${share.subtitle}`]),
    '',
    ...results.map(resultToShareableLine),
  ];

  const position = useMemo(
    () => ({
      ...initialPosition,
      actor_squares: actorSquares,
    }),
    [actorSquares, initialPosition],
  );

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isSolution && !isFinished) {
      interval = setInterval(emphasizeReset, 2000);
    }
    return () => clearInterval(interval);
  }, [isFinished, isSolution]);

  const onMoveActor = (step: SolutionStep) => {
    const updatedSolution = [...solution, step];
    if (is_solution(initialPosition, updatedSolution)) {
      checkSolution(updatedSolution)
        .then((result) => {
          if (FINISHING_OUTCOMES.includes(result)) {
            setIsResultsOpen(true);
          }
          setResults((currentResults) => [
            ...currentResults,
            {
              time: timeMillis.peek(),
              outcome: result,
              solution: updatedSolution,
            },
          ]);
        })
        .catch((err) => console.log(err));
    }
    setSolution(updatedSolution);
  };

  const handleReset = () => {
    if (!isSolution) {
      setResults([
        ...results,
        {
          time: timeMillis.peek(),
          outcome: CHECK_SOLUTION_RESULTS.NotASolution,
          solution,
        },
      ]);
    }
    setSolution([]);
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
              paused={isFinished}
              moves={solution.length}
              best={bestMoves}
              tries={results.length}
            />
            <div className={style.progress}>
              <Meter {...SOLVE_PROGRESS_METERS[getSolveProgress(results)]} />
            </div>
            <Divider />
            <FlexCenter>
              <div ref={resetButton}>
                <ThemedButton
                  disabled={solution.length === 0 || isFinished}
                  onClick={handleReset}
                >
                  Reset
                </ThemedButton>
              </div>
              <ThemedButton
                disabled={results.length === 0}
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
                [...results.map(resultToNamedSolution), ...revealedSolutions],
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

export const SoloPuzzle = ({
  autoStart = false,
  ...props
}: SoloPuzzleProps & { autoStart?: boolean }) => {
  const [isStarted, setIsStarted] = useState(autoStart);

  if (!isStarted) {
    return (
      <UnstartedSoloPuzzle
        title={props.title}
        panelActions={props.panelActions}
        onStart={() => setIsStarted(true)}
      />
    );
  }

  return <StartedSoloPuzzle {...props} />;
};
