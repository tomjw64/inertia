import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { FlexCenter } from '../../components/flex-center';
import { PlayableBoard } from '../../components/playable-board';
import { AppControls } from '../../components/room-controls';
import { ThemedPanel } from '../../components/themed-panel';
import { defaultPosition } from '../../utils/board';
import { getBackendUrl } from '../../utils/backend';
import {
  apply_solution,
  CheckSolutionResult,
  decode_position,
  encode_solution,
  is_solution,
  Solution,
  SolutionStep,
} from 'inertia-core';
import { RenderWhen } from '../../components/utils/RenderWhen';
import { ErrorPage } from '../../components/error-page';
import { PanelTitle } from '../../components/panel-title';
import { Divider } from '../../components/divider';
import { ThemedButton } from '../../components/themed-form';
import { Inset } from '../../components/inset';
import { CHECK_SOLUTION_RESULTS } from '../../utils/check-solution-result';
import { mmssccFormat } from '../../utils/time';
import { useStopwatch } from '../../utils/hooks/use-stopwatch';
import style from './style.module.scss';
import { SolutionTray } from '../../components/solution-tray';
import { FullWidth } from '../../components/full-width';
import { SolveStats } from '../../components/solve-stats';
import { minBy } from 'es-toolkit';
import { usePopup } from '../../utils/popup';
import { Popup } from '../../components/popup';
import { shake } from '../../animations/shake';
import { Modal } from '../../components/modal';
import { getBoardExplorerUrl } from '../../utils/url-params';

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
const ROCKET = '\u{1F680}';
const ASTRONAUT = '\u{1F9D1}\u{200D}\u{1F680}';

const CHECK_SOLUTION_RESULT_TO_EMOJI = {
  [CHECK_SOLUTION_RESULTS.NotASolution]: RED_CIRCLE,
  [CHECK_SOLUTION_RESULTS.InferiorSolution]: YELLOW_CIRCLE,
  [CHECK_SOLUTION_RESULTS.ComparableSolution]: GREEN_CIRCLE,
  [CHECK_SOLUTION_RESULTS.SuperiorSolution]: QUESTION_MARK,
};

const CHECK_SOLUTION_RESULT_TO_LABEL = {
  [CHECK_SOLUTION_RESULTS.NotASolution]: 'No solution',
  [CHECK_SOLUTION_RESULTS.InferiorSolution]: 'Solved',
  [CHECK_SOLUTION_RESULTS.ComparableSolution]: 'Optimal',
  [CHECK_SOLUTION_RESULTS.SuperiorSolution]: 'Unexpected',
};

const resultToNamedSolution = (result: SolveResult, index: number) => ({
  name: `Attempt ${index + 1} (${CHECK_SOLUTION_RESULT_TO_LABEL[result.outcome]})`,
  solution: result.solution,
});

const resultToShareableLines = (result: SolveResult) => {
  return `${CHECK_SOLUTION_RESULT_TO_EMOJI[result.outcome]} ${mmssccFormat(result.time)}`;
};

const ResultsModal = ({
  shareableResultLines,
  onViewAttempts,
  onClose,
}: {
  shareableResultLines: string[];
  onViewAttempts: () => void;
  onClose: () => void;
}) => {
  const copiedPopupElement = useRef<HTMLDivElement>(null);
  const popup = usePopup();

  return (
    <Modal onClose={onClose}>
      <ThemedPanel>
        <FlexCenter column>
          <PanelTitle>Results</PanelTitle>
          <Divider />
          <Inset>
            {shareableResultLines.map((line) => (
              <p className={style.shareableResultLine} key={line}>
                {line}
              </p>
            ))}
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
                    .writeText(shareableResultLines.join('\n'))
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
            <ThemedButton onClick={onClose}>Close</ThemedButton>
          </FlexCenter>
        </FlexCenter>
      </ThemedPanel>
    </Modal>
  );
};

export const Daily = () => {
  const [fetchError, setFetchError] = useState(false);
  const [date, setDate] = useState('');
  const [initialPosition, setInitialPosition] = useState(defaultPosition());
  const [solution, setSolution] = useState<Solution>([]);
  const [results, setResults] = useState<SolveResult[]>([]);
  const [isOptimalSolutionFound, setIsOptimalSolutionFound] = useState(false);
  const { timeMillis } = useStopwatch({ paused: isOptimalSolutionFound });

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
    `${ROCKET}${ASTRONAUT} Inertia Daily ${ASTRONAUT}${ROCKET}`,
    `${STAR} ${date} ${STAR}`,
    ...results.map(resultToShareableLines),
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
    if (isSolution && !isOptimalSolutionFound) {
      interval = setInterval(emphasizeReset, 2000);
    }
    return () => clearInterval(interval);
  }, [isOptimalSolutionFound, isSolution]);

  useEffect(() => {
    const getDailyPosition = async () => {
      const response = await fetch(getBackendUrl('daily'));
      const data = await response.json();
      const decodedResponsePosition = decode_position(data.position);
      if (!decodedResponsePosition) {
        setFetchError(true);
        return;
      }
      setDate(data.date);
      setInitialPosition(decodedResponsePosition);
    };
    getDailyPosition().catch((err) => {
      console.error(err);
      setFetchError(true);
    });
  }, []);

  const onMoveActor = (step: SolutionStep) => {
    const updatedSolution = [...solution, step];
    if (is_solution(initialPosition, updatedSolution)) {
      const checkSolution = async () => {
        const response = await fetch(getBackendUrl('check-daily'), {
          method: 'PUT',
          body: encode_solution(updatedSolution),
        });
        const data = await response.json();
        const result = data.result as CheckSolutionResult;
        if (result === CHECK_SOLUTION_RESULTS.ComparableSolution) {
          setIsOptimalSolutionFound(true);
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
      };
      checkSolution().catch((err) => console.log(err));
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
      <AppControls />
      <RenderWhen when={fetchError}>
        <ErrorPage>Server error. Try again later.</ErrorPage>
      </RenderWhen>
      <RenderWhen when={!fetchError}>
        <FlexCenter wrap>
          <ThemedPanel>
            <FlexCenter column>
              <PanelTitle>Daily Puzzle - {date} </PanelTitle>
              <Divider />
              <SolveStats
                time={timeMillis}
                paused={isOptimalSolutionFound}
                moves={solution.length}
                best={bestMoves}
                tries={results.length}
              />
              <Divider text="Solution" />
              <FullWidth>
                <SolutionTray solution={solution} expanded />
              </FullWidth>
              <Divider />
              <FlexCenter>
                <div ref={resetButton}>
                  <ThemedButton
                    disabled={solution.length === 0 || isOptimalSolutionFound}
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
            shareableResultLines={shareableResultLines}
            onViewAttempts={() =>
              window.open(
                getBoardExplorerUrl(
                  initialPosition,
                  results.map(resultToNamedSolution),
                ),
                '_blank',
              )
            }
            onClose={() => setIsResultsOpen(false)}
          />
        </RenderWhen>
      </RenderWhen>
    </>
  );
};
