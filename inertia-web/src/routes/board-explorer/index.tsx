import { apply_solution, Solution, SolutionStep } from 'inertia-core';
import { useState } from 'preact/hooks';
import { Divider } from '../../components/divider';
import { MessagePage } from '../../components/message-page';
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
import { usePlayhead } from '../../utils/hooks/use-playhead';
import {
  useUrlSyncedPositionsState,
  useUrlSyncedSolutionsState,
} from '../../utils/url-params';
import { SolutionTray } from '../../components/solution-tray';

const NEW_SOLUTION_NAME = 'New solution';

const ExpandableSolution = ({
  solution,
  expanded,
  selectedStep,
  onDelete,
  onToggleExpanded,
  onSelectStep,
  onChangeName,
}: {
  solution: NamedSolution;
  expanded: boolean;
  selectedStep: number;
  onDelete: () => void;
  onToggleExpanded: () => void;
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
        <ThemedButton onClick={onToggleExpanded}>
          {expanded ? 'Hide' : 'View'}
        </ThemedButton>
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
    return <MessagePage>Could not parse position from url.</MessagePage>;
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
    position: solutionStepIndex,
    isPlaying,
    seek: seekStep,
    playTo: playToStep,
    pause,
  } = usePlayhead(-1, (ACTOR_FLIP_ANIMATE_DURATION + 0.1) * 1000);

  const activeSolution = solutions[activeSolutionIndex];
  const lastStepIndex = (activeSolution?.solution.length ?? 0) - 1;
  const appliedSolution =
    activeSolution?.solution.slice(0, solutionStepIndex + 1) ?? [];

  const position = {
    ...initialPosition,
    actor_squares: apply_solution(initialPosition, appliedSolution),
  };

  const selectSolution = (idx: number) => {
    setActiveSolutionIndex(idx);
    seekStep(-1);
  };

  const addSolution = (solution: Solution) => {
    setSolutions([...solutions, { name: NEW_SOLUTION_NAME, solution }]);
    setActiveSolutionIndex(solutions.length);
  };

  const deleteSolution = (idx: number) => {
    setSolutions(solutions.toSpliced(idx, 1));
    if (activeSolutionIndex === idx) {
      selectSolution(-1);
      return;
    }
    if (activeSolutionIndex > idx) {
      setActiveSolutionIndex(activeSolutionIndex - 1);
    }
  };

  const onMoveActor = (step: SolutionStep) => {
    seekStep(solutionStepIndex + 1);
    if (!activeSolution) {
      addSolution([step]);
      return;
    }
    setSolutions(
      solutions.with(activeSolutionIndex, {
        ...activeSolution,
        solution: [...appliedSolution, step],
      }),
    );
  };

  const handlePlayPause = () => {
    if (isPlaying) {
      pause();
      return;
    }
    if (solutionStepIndex === lastStepIndex) {
      seekStep(-1);
    }
    playToStep(lastStepIndex);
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
              {solutions.map((solution, idx) => (
                <ExpandableSolution
                  key={idx}
                  solution={solution}
                  expanded={activeSolutionIndex === idx}
                  selectedStep={solutionStepIndex}
                  onChangeName={(name) =>
                    setSolutions(solutions.with(idx, { ...solution, name }))
                  }
                  onDelete={() => deleteSolution(idx)}
                  onSelectStep={seekStep}
                  onToggleExpanded={() =>
                    selectSolution(activeSolutionIndex === idx ? -1 : idx)
                  }
                />
              ))}
            </RenderWhen>
            <Divider />
            <FlexCenter>
              <ThemedButton onClick={() => addSolution([])}>
                New Solution
              </ThemedButton>
              <ThemedFormLine>
                <ThemedButton
                  disabled={!activeSolution}
                  onClick={() => seekStep(Math.max(-1, solutionStepIndex - 1))}
                >
                  &lt;
                </ThemedButton>
                <ThemedButton
                  disabled={!activeSolution}
                  onClick={() =>
                    seekStep(Math.min(lastStepIndex, solutionStepIndex + 1))
                  }
                >
                  &gt;
                </ThemedButton>
              </ThemedFormLine>
              <ThemedButton
                disabled={!activeSolution}
                onClick={handlePlayPause}
              >
                {isPlaying ? 'Pause' : 'Play'}
              </ThemedButton>
            </FlexCenter>
          </FlexCenter>
        </ThemedPanel>
        <PlayableBoard
          position={position}
          interactive={!isPlaying}
          onMoveActor={onMoveActor}
        />
      </FlexCenter>
    </>
  );
};
