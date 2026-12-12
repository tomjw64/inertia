import KeyboardArrowDownIcon from '@material-symbols/svg-600/outlined/keyboard_arrow_down.svg';
import KeyboardArrowUpIcon from '@material-symbols/svg-600/outlined/keyboard_arrow_up.svg';
import { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  apply_solution,
  CheckSolutionResult,
  is_solution,
  Position,
  Solution,
  SolutionStep,
} from 'inertia-core';
import { FlexCenter } from '../flex-center';
import { PlayableBoard } from '../playable-board';
import { ThemedPanel } from '../themed-panel';
import { RenderWhen } from '../utils/RenderWhen';
import { PanelTitle } from '../panel-title';
import { Divider } from '../divider';
import { ThemedButton } from '../themed-form';
import { Tray } from '../tray';
import { SolutionTray } from '../solution-tray';
import { FullWidth } from '../full-width';
import { Timer } from '../timer';
import { Popup } from '../popup';
import { BlockText } from '../block-text';
import { CHECK_SOLUTION_RESULTS } from '../../utils/check-solution-result';
import { mmssccFormat } from '../../utils/time';
import { useStopwatch } from '../../utils/hooks/use-stopwatch';
import { usePopup } from '../../utils/popup';
import { shake } from '../../animations/shake';
import style from './style.module.scss';

type SolveResult = {
  time: number;
  outcome: CheckSolutionResult;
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

const resultToShareableLines = (result: SolveResult) => {
  return `${CHECK_SOLUTION_RESULT_TO_EMOJI[result.outcome]} ${mmssccFormat(result.time)}`;
};

export const SoloPuzzle = ({
  title,
  shareTitle,
  shareSubtitle,
  initialPosition,
  checkSolution,
  children,
}: {
  title: string;
  shareTitle: string;
  shareSubtitle: string;
  initialPosition: Position;
  checkSolution: (solution: Solution) => Promise<CheckSolutionResult>;
  children?: (state: { hasFoundSolution: boolean }) => ComponentChildren;
}) => {
  const [solution, setSolution] = useState<Solution>([]);
  const [results, setResults] = useState<SolveResult[]>([]);
  const [isOptimalSolutionFound, setIsOptimalSolutionFound] = useState(false);
  const { timeMillis } = useStopwatch({ paused: isOptimalSolutionFound });

  const [isLegendExpanded, setIsLegendExpanded] = useState(false);
  const LegendExpandIcon = isLegendExpanded
    ? KeyboardArrowUpIcon
    : KeyboardArrowDownIcon;

  const sharePopupElement = useRef<HTMLDivElement>(null);
  const popup = usePopup();

  const resetButton = useRef<HTMLDivElement>(null);
  const emphasizeReset = () => shake(resetButton.current);
  const shareButton = useRef<HTMLDivElement>(null);
  const emphasizeShare = () => shake(shareButton.current);

  const [wereResultsCopied, setWereResultsCopied] = useState(false);

  const hasFoundSolution = results.some(
    ({ outcome }) => outcome !== CHECK_SOLUTION_RESULTS.NotASolution,
  );
  const actorSquares = apply_solution(initialPosition, solution);
  const isSolution = is_solution(initialPosition, solution);
  const shareableResultLines = [
    `${ROCKET}${ASTRONAUT} ${shareTitle} ${ASTRONAUT}${ROCKET}`,
    `${STAR} ${shareSubtitle} ${STAR}`,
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
    if (isSolution && !wereResultsCopied) {
      const emphasis = isOptimalSolutionFound ? emphasizeShare : emphasizeReset;
      interval = setInterval(emphasis, 2000);
    }
    return () => clearInterval(interval);
  }, [isOptimalSolutionFound, isSolution, wereResultsCopied]);

  const onMoveActor = (step: SolutionStep) => {
    const updatedSolution = [...solution, step];
    if (is_solution(initialPosition, updatedSolution)) {
      checkSolution(updatedSolution)
        .then((result) => {
          if (result === CHECK_SOLUTION_RESULTS.ComparableSolution) {
            setIsOptimalSolutionFound(true);
          }
          setResults((currentResults) => [
            ...currentResults,
            {
              time: timeMillis.peek(),
              outcome: result,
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
        },
      ]);
    }
    setSolution([]);
  };

  return (
    <FlexCenter wrap>
      <ThemedPanel>
        <FlexCenter column>
          <PanelTitle>{title}</PanelTitle>
          <Divider text="Timer" />
          <Timer time={timeMillis} paused={isOptimalSolutionFound} />
          <Divider text="Solution" />
          <FullWidth>
            <SolutionTray solution={solution} expanded />
          </FullWidth>
          <RenderWhen when={results.length > 0}>
            <Divider text="Results" />
            <Tray expanded inset>
              {shareableResultLines.map((result) => (
                <p className={style.shareableResultLine} key={result}>
                  {result}
                </p>
              ))}
            </Tray>
            <FlexCenter column>
              <ThemedButton
                onClick={() => setIsLegendExpanded(!isLegendExpanded)}
              >
                Legend
                <LegendExpandIcon />
              </ThemedButton>
              <Tray inset expanded={isLegendExpanded}>
                <BlockText>{RED_CIRCLE}: No solution found</BlockText>
                <BlockText>{YELLOW_CIRCLE}: Solution found</BlockText>
                <BlockText>{GREEN_CIRCLE}: Best solution found</BlockText>
              </Tray>
            </FlexCenter>
          </RenderWhen>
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
            <div>
              <div ref={shareButton}>
                <ThemedButton
                  disabled={results.length === 0}
                  onClick={() => {
                    setWereResultsCopied(true);
                    navigator.clipboard
                      .writeText(shareableResultLines.join('\n'))
                      .then(() => popup(sharePopupElement.current))
                      .catch((e) => {
                        throw new Error('Failed to write to clipboard: ', e);
                      });
                  }}
                >
                  Share Results
                </ThemedButton>
              </div>
              <Popup ref={sharePopupElement}>
                Results copied to clipboard!
              </Popup>
            </div>
            {children?.({ hasFoundSolution })}
          </FlexCenter>
        </FlexCenter>
      </ThemedPanel>
      <PlayableBoard
        position={position}
        interactive={!isSolution}
        onMoveActor={onMoveActor}
      />
    </FlexCenter>
  );
};
