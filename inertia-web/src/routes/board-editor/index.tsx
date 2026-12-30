import {
  ActorSquares,
  Position,
  WalledBoard,
  WallGrid,
  WallGroup,
} from 'inertia-core';
import {
  get_min_assists_board,
  get_group_min_moves_board,
  get_min_moves_board,
  solve,
  get_min_crawls_board,
} from 'inertia-core';
import { useCallback, useEffect, useState } from 'preact/hooks';
import { Divider } from '../../components/divider';
import { ErrorPage } from '../../components/error-page';
import { FlexCenter } from '../../components/flex-center';
import { PanelTitle } from '../../components/panel-title';
import { PositionNameInput } from '../../components/position-name-input';
import { AppControls } from '../../components/room-controls';
import {
  SimpleBoard,
  SquareMouseEvent,
  SquareRegionType,
} from '../../components/simple-board';
import { ThemedButton, ThemedFormLine } from '../../components/themed-form';
import { ThemedPanel } from '../../components/themed-panel';
import { emptyBoard } from '../../utils/board';
import {
  clearUrlParams,
  getBoardExplorerUrl,
  useUrlSyncedPositionsState,
} from '../../utils/url-params';
import { BoardSelection, isActorSelection } from '../../utils/selection';

const toggleGridWall = (grid: WallGrid, line: number, index: number) => {
  const group = grid[line]!;
  if (index < 0 || index >= group.length) {
    return grid;
  }
  return grid.with(
    line,
    group.with(index, !group[index]) as WallGroup,
  ) as WallGrid;
};

// TODO: use wasm and reuse logic from walled_board.rs (requires internet)?
const toggleWall = (
  walls: WalledBoard,
  row: number,
  column: number,
  region: SquareRegionType,
): WalledBoard => {
  switch (region) {
    case SquareRegionType.LEFT:
      return {
        ...walls,
        vertical: toggleGridWall(walls.vertical, row, column - 1),
      };
    case SquareRegionType.RIGHT:
      return {
        ...walls,
        vertical: toggleGridWall(walls.vertical, row, column),
      };
    case SquareRegionType.TOP:
      return {
        ...walls,
        horizontal: toggleGridWall(walls.horizontal, column, row - 1),
      };
    case SquareRegionType.BOTTOM:
      return {
        ...walls,
        horizontal: toggleGridWall(walls.horizontal, column, row),
      };
    case SquareRegionType.CENTER:
      return walls;
  }
};

const META_BOARD_OPTIONS = [
  { label: 'Min Assists', get: get_min_assists_board },
  { label: 'Min Moves', get: get_min_moves_board },
  { label: 'Group Min Moves', get: get_group_min_moves_board },
  { label: 'Min Crawls', get: get_min_crawls_board },
];

type MetaBoardOption = (typeof META_BOARD_OPTIONS)[number];

export const BoardEditor = () => {
  const [metaBoardOption, setMetaBoardOption] =
    useState<MetaBoardOption | null>(null);

  const [selection, setSelection] = useState<BoardSelection>(
    BoardSelection.NONE,
  );
  const deselect = useCallback(() => setSelection(BoardSelection.NONE), []);

  const [positions, setPositions] = useUrlSyncedPositionsState();

  const [mouseOverIndicatorWall, setMouseOverIndicatorWall] =
    useState(emptyBoard());

  useEffect(() => {
    clearUrlParams(['solution']);
  }, []);

  const namedPosition = positions[0];
  if (!namedPosition) {
    return <ErrorPage>Could not parse position from url.</ErrorPage>;
  }
  const { position } = namedPosition;

  const updatePosition = (update: Partial<Position>) =>
    setPositions([{ ...namedPosition, position: { ...position, ...update } }]);

  const openBoardExplorer = () => {
    window.open(getBoardExplorerUrl(namedPosition), '_blank');
  };

  const openSolvedInBoardExplorer = () => {
    const start = Date.now();
    const solution = solve(position);
    const end = Date.now();
    if (solution) {
      console.log(
        `Solution of length ${solution?.length} solved in ${(end - start) / 1000} seconds.`,
      );
    }
    const solutions = solution ? [{ name: 'Optimal', solution }] : [];
    window.open(getBoardExplorerUrl(namedPosition, solutions), '_blank');
  };

  const handleClickRegion = (event: SquareMouseEvent) => {
    const { squareIndex, region, row, column } = event;

    if (
      selection === BoardSelection.NONE &&
      region !== SquareRegionType.CENTER
    ) {
      updatePosition({
        walled_board: toggleWall(position.walled_board, row, column, region),
      });
      return;
    }

    const selectingActorIndex = position.actor_squares.indexOf(squareIndex);
    if (selectingActorIndex !== -1) {
      setSelection(
        selection === selectingActorIndex
          ? BoardSelection.NONE
          : selectingActorIndex,
      );
      return;
    }

    const isSelectingGoal = position.goal === squareIndex;
    if (isSelectingGoal) {
      setSelection(
        selection === BoardSelection.GOAL
          ? BoardSelection.NONE
          : BoardSelection.GOAL,
      );
      return;
    }

    if (isActorSelection(selection)) {
      updatePosition({
        actor_squares: position.actor_squares.with(
          selection,
          squareIndex,
        ) as ActorSquares,
      });
      setSelection(BoardSelection.NONE);
      return;
    }

    if (selection === BoardSelection.GOAL) {
      updatePosition({ goal: squareIndex });
      setSelection(BoardSelection.NONE);
      return;
    }
  };

  const handleMouseEnterRegion = (event: SquareMouseEvent) => {
    if (selection !== BoardSelection.NONE) {
      return;
    }
    const { row, column, region } = event;
    setMouseOverIndicatorWall(toggleWall(emptyBoard(), row, column, region));
  };

  const handleMouseLeaveBoard = () => {
    setMouseOverIndicatorWall(emptyBoard());
  };

  return (
    <>
      <AppControls />
      <FlexCenter wrap>
        <ThemedPanel>
          <FlexCenter column>
            <PanelTitle>Board Editor</PanelTitle>
            <Divider />
            <PositionNameInput
              value={namedPosition.name ?? ''}
              onChange={(name) => setPositions([{ ...namedPosition, name }])}
            />
            <Divider />
            <ThemedButton onClick={openBoardExplorer}>
              View in Board Explorer
            </ThemedButton>
            <ThemedButton onClick={openSolvedInBoardExplorer}>
              Solve in Board Explorer
            </ThemedButton>
            <Divider />
            MetaBoard Options
            <ThemedFormLine>
              <ThemedButton onClick={() => setMetaBoardOption(null)}>
                None
              </ThemedButton>
              {META_BOARD_OPTIONS.map((option) => (
                <ThemedButton
                  key={option.label}
                  onClick={() => setMetaBoardOption(option)}
                >
                  {option.label}
                </ThemedButton>
              ))}
            </ThemedFormLine>
          </FlexCenter>
        </ThemedPanel>
        <SimpleBoard
          onPressOutsideBoard={deselect}
          metaBoard={metaBoardOption?.get(position)}
          position={position}
          selection={selection}
          indicatorWalls={mouseOverIndicatorWall}
          onClickRegion={handleClickRegion}
          onMouseEnterRegion={handleMouseEnterRegion}
          onMouseLeaveBoard={handleMouseLeaveBoard}
          interactive
        />
      </FlexCenter>
    </>
  );
};
