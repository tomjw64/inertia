import { apply_solution, SolutionStep } from 'inertia-core';
import { useMemo, useState } from 'preact/hooks';
import { Divider } from '../../components/divider';
import { ErrorPage } from '../../components/error-page';
import { FlexCenter } from '../../components/flex-center';
import { PanelTitle } from '../../components/panel-title';
import { PositionNameInput } from '../../components/position-name-input';
import { PlayableBoard } from '../../components/playable-board';
import { AppControls } from '../../components/room-controls';
import { ACTOR_FLIP_ANIMATE_DURATION } from '../../components/simple-board';
import {
  ThemedButton,
  ThemedFormLine,
  ThemedInput,
} from '../../components/themed-form';
import { ThemedPanel } from '../../components/themed-panel';
import { RenderWhen } from '../../components/utils/RenderWhen';
import { NamedPosition, NamedSolution } from '../../types';
import { useSteppedCounter } from '../../utils/hooks/use-stepped-counter';
import {
  useUrlSyncedPositionsState,
  useUrlSyncedSolutionsState,
} from '../../utils/url-params';
import { SolutionTray } from '../../components/solution-tray';

const NEW_SOLUTION_NAME = 'New solution';
const NEW_SOLUTION = { name: NEW_SOLUTION_NAME, solution: [] };

const ExpandableSolution = ({
  solution,
  expanded,
  selectedStep,
  onDelete,
  onSelect,
  onHide,
  onSelectStep,
  onChangeName,
}: {
  solution: NamedSolution;
  expanded: boolean;
  selectedStep: number;
  onDelete: () => void;
  onSelect: () => void;
  onHide: () => void;
  onSelectStep: (idx: number) => void;
  onChangeName: (name: string) => void;
}) => {
  return (
    <div>
      <ThemedFormLine>
        <ThemedInput
          onInput={(e) => {
            onChangeName(e.currentTarget.value);
          }}
          value={solution.name}
        />
        <RenderWhen when={expanded}>
          <ThemedButton onClick={onHide}>Hide</ThemedButton>
        </RenderWhen>
        <RenderWhen when={!expanded}>
          <ThemedButton onClick={onSelect}>View</ThemedButton>
        </RenderWhen>
        <ThemedButton onClick={onDelete}>Delete</ThemedButton>
      </ThemedFormLine>
      <SolutionTray
        solution={solution.solution}
        expanded={expanded}
        selectedStep={selectedStep}
        onSelectStep={onSelectStep}
      />
    </div>
  );
};

export const BoardExplorer = () => {
  const [positions, setPositions] = useUrlSyncedPositionsState();
  const namedPosition = positions[0];

  if (!namedPosition) {
    return <ErrorPage>Could not parse position from url.</ErrorPage>;
  }

  return (
    <NonEmptyBoardExplorer
      namedPosition={namedPosition}
      onChange={(namedPosition) => setPositions([namedPosition])}
    />
  );
};

const NonEmptyBoardExplorer = ({
  namedPosition,
  onChange,
}: {
  namedPosition: NamedPosition;
  onChange: (namedPosition: NamedPosition) => void;
}) => {
  const initialPosition = namedPosition.position;
  const [solutions, setSolutions] = useUrlSyncedSolutionsState();
  const [activeSolutionIndex, setActiveSolutionIndex] = useState(-1);
  const {
    value: solutionStepIndex,
    isAnimating,
    jumpTo: jumpToStep,
    animateTo: animateToStep,
    stop: stopAnimation,
  } = useSteppedCounter(-1, (ACTOR_FLIP_ANIMATE_DURATION + 0.1) * 1000);

  const activeSolution = solutions[activeSolutionIndex];
  const lastStepIndex = (activeSolution?.solution.length ?? 0) - 1;
  const appliedSolution = activeSolution?.solution?.slice(
    0,
    solutionStepIndex + 1,
  );

  const actorSquares = appliedSolution
    ? apply_solution(initialPosition, appliedSolution)
    : initialPosition.actor_squares;

  const position = useMemo(
    () => ({
      walled_board: initialPosition.walled_board,
      goal: initialPosition.goal,
      actor_squares: actorSquares,
    }),
    [actorSquares, initialPosition.goal, initialPosition.walled_board],
  );

  const onMoveActor = (step: SolutionStep) => {
    jumpToStep(solutionStepIndex + 1);
    setSolutions((solutions) => {
      if (!activeSolution) {
        return [...solutions, { name: 'New solution', solution: [step] }];
      }
      return solutions.with(activeSolutionIndex, {
        name: activeSolution.name,
        solution: appliedSolution ? [...appliedSolution, step] : [step],
      });
    });
    setActiveSolutionIndex((activeSolutionIndex) => {
      if (!activeSolution) {
        return solutions.length;
      }
      return activeSolutionIndex;
    });
  };

  const handlePlayPause = () => {
    if (isAnimating) {
      stopAnimation();
      return;
    }
    if (solutionStepIndex === lastStepIndex) {
      jumpToStep(-1);
    }
    animateToStep(lastStepIndex);
  };

  return (
    <>
      <AppControls />
      <FlexCenter wrap>
        <ThemedPanel>
          <FlexCenter column>
            <PanelTitle>Board Explorer</PanelTitle>
            <Divider />
            <PositionNameInput
              value={namedPosition.name ?? ''}
              onChange={(name) => onChange({ ...namedPosition, name })}
            />
            <RenderWhen when={solutions.length > 0}>
              <Divider />
              {solutions.map((solution, idx) => {
                return (
                  <ExpandableSolution
                    key={idx}
                    solution={solution}
                    expanded={activeSolutionIndex === idx}
                    selectedStep={solutionStepIndex}
                    onChangeName={(name) => {
                      setSolutions(solutions.with(idx, { ...solution, name }));
                    }}
                    onDelete={() => {
                      const remainingSolutions = solutions.toSpliced(idx, 1);
                      setSolutions(remainingSolutions);
                      if (activeSolutionIndex === idx) {
                        jumpToStep(-1);
                      }
                      const adjustedIndex =
                        activeSolutionIndex < idx
                          ? activeSolutionIndex
                          : activeSolutionIndex - 1;
                      setActiveSolutionIndex((activeSolutionIndex) => {
                        if (
                          activeSolutionIndex === idx ||
                          activeSolutionIndex === -1
                        ) {
                          return -1;
                        }
                        return Math.max(0, adjustedIndex);
                      });
                    }}
                    onSelectStep={jumpToStep}
                    onSelect={() => {
                      setActiveSolutionIndex(idx);
                      jumpToStep(-1);
                    }}
                    onHide={() => {
                      setActiveSolutionIndex(-1);
                      jumpToStep(-1);
                    }}
                  />
                );
              })}
            </RenderWhen>
            <Divider />
            <FlexCenter>
              <ThemedButton
                onClick={() => {
                  setSolutions([...solutions, NEW_SOLUTION]);
                  setActiveSolutionIndex(solutions.length);
                }}
              >
                New Solution
              </ThemedButton>
              <ThemedFormLine>
                <ThemedButton
                  disabled={!activeSolution}
                  onClick={() => {
                    jumpToStep(Math.max(-1, solutionStepIndex - 1));
                  }}
                >
                  &lt;
                </ThemedButton>
                <ThemedButton
                  disabled={!activeSolution}
                  onClick={() => {
                    jumpToStep(Math.min(lastStepIndex, solutionStepIndex + 1));
                  }}
                >
                  &gt;
                </ThemedButton>
              </ThemedFormLine>
              <ThemedButton
                disabled={!activeSolution}
                onClick={handlePlayPause}
              >
                {isAnimating ? 'Pause' : 'Play'}
              </ThemedButton>
            </FlexCenter>
          </FlexCenter>
        </ThemedPanel>
        <PlayableBoard
          position={position}
          interactive={!isAnimating}
          onMoveActor={onMoveActor}
        />
      </FlexCenter>
    </>
  );
};
