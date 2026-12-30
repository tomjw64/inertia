import {
  get_movement_for_actor,
  get_movement_ray_for_actor,
  Position,
  SolutionStep,
} from 'inertia-core';
import {
  SimpleBoard,
  SquareMouseEvent,
  SquareRegionType,
} from '../simple-board';
import { ActorFormation } from '../space-layer';
import { useCallback, useMemo, useState } from 'preact/hooks';
import { mapValues } from 'es-toolkit';
import { DIRECTIONS } from '../../utils/direction';
import { BoardSelection } from '../../utils/selection';
import { fromSquares, removeSquares, union } from '../../utils/bitboard';

export const PlayableBoard = ({
  position,
  interactive,
  onMoveActor,
  formation,
}: {
  position: Position;
  interactive?: boolean;
  onMoveActor?: (solutionStep: SolutionStep) => void;
  formation?: ActorFormation;
}) => {
  const [selection, setSelection] = useState<BoardSelection>(
    BoardSelection.NONE,
  );
  const deselect = useCallback(() => setSelection(BoardSelection.NONE), []);

  const movementRaySquares = useMemo(() => {
    return mapValues(DIRECTIONS, (direction) =>
      removeSquares(
        get_movement_ray_for_actor(position, selection, direction),
        position.actor_squares,
      ),
    );
  }, [position, selection]);
  const indicatorSquares = useMemo(
    () => union(Object.values(movementRaySquares)),
    [movementRaySquares],
  );

  const movementSquares = useMemo(() => {
    return mapValues(DIRECTIONS, (direction) =>
      get_movement_for_actor(position, selection, direction),
    );
  }, [position, selection]);
  const emphasizedIndicatorSquares = useMemo(
    () =>
      removeSquares(
        fromSquares(Object.values(movementSquares)),
        position.actor_squares,
      ),
    [movementSquares, position],
  );

  const onClickRegion = (event: SquareMouseEvent) => {
    const { squareIndex, region } = event;

    const selectingActorIndex = position.actor_squares.indexOf(squareIndex);
    if (region === SquareRegionType.CENTER && selectingActorIndex !== -1) {
      setSelection(
        selection === selectingActorIndex
          ? BoardSelection.NONE
          : selectingActorIndex,
      );
      return;
    }

    for (const direction of Object.values(DIRECTIONS)) {
      if (movementRaySquares[direction][squareIndex]) {
        onMoveActor?.({
          actor: selection,
          direction: direction,
        });
        return;
      }
    }

    setSelection(BoardSelection.NONE);
  };

  return (
    <SimpleBoard
      onPressOutsideBoard={deselect}
      position={position}
      selection={interactive ? selection : BoardSelection.NONE}
      interactive={interactive}
      formation={formation}
      onClickRegion={onClickRegion}
      indicatorSquares={interactive ? indicatorSquares : undefined}
      emphasizedIndicatorSquares={
        interactive ? emphasizedIndicatorSquares : undefined
      }
    />
  );
};
