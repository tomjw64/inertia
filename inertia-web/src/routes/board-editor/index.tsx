import {
  ActorSquares,
  MetaBoardWrapper,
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
import { useEffect, useState } from 'preact/hooks';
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
import {
  BoardSelection,
  isActorSelection,
  useClickAwayDeselect,
} from '../../utils/selection';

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

export const BoardEditor = () => {
  const [metaBoardType, setMetaBoardType] = useState('');

  const [selection, setSelection] = useState<BoardSelection>(
    BoardSelection.NONE,
  );
  useClickAwayDeselect(setSelection);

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
      setPositions([
        {
          ...namedPosition,
          position: {
            ...position,
            walled_board: toggleWall(
              position.walled_board,
              row,
              column,
              region,
            ),
          },
        },
      ]);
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
      setPositions([
        {
          ...namedPosition,
          position: {
            ...position,
            actor_squares: position.actor_squares.with(
              selection,
              squareIndex,
            ) as ActorSquares,
          },
        },
      ]);
      setSelection(BoardSelection.NONE);
      return;
    }

    if (selection === BoardSelection.GOAL) {
      setPositions([
        {
          ...namedPosition,
          position: {
            ...position,
            goal: squareIndex,
          },
        },
      ]);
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

  let metaBoard: MetaBoardWrapper | undefined;
  if (metaBoardType === 'min_moves') {
    metaBoard = get_min_moves_board(position);
  } else if (metaBoardType === 'group_min_moves') {
    metaBoard = get_group_min_moves_board(position);
  } else if (metaBoardType === 'min_assists') {
    metaBoard = get_min_assists_board(position);
  } else if (metaBoardType === 'min_crawls') {
    metaBoard = get_min_crawls_board(position);
  }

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
              <ThemedButton onClick={() => setMetaBoardType('')}>
                None
              </ThemedButton>
              <ThemedButton onClick={() => setMetaBoardType('min_assists')}>
                Min Assists
              </ThemedButton>
              <ThemedButton onClick={() => setMetaBoardType('min_moves')}>
                Min Moves
              </ThemedButton>
              <ThemedButton onClick={() => setMetaBoardType('group_min_moves')}>
                Group Min Moves
              </ThemedButton>
              <ThemedButton onClick={() => setMetaBoardType('min_crawls')}>
                Min Crawls
              </ThemedButton>
            </ThemedFormLine>
          </FlexCenter>
        </ThemedPanel>
        <SimpleBoard
          metaBoard={metaBoard}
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
