import classNames from 'classnames';
import {
  ExpandedBitBoard,
  MetaBoardWrapper,
  Position,
  WalledBoard,
} from 'inertia-core';
import { animate } from 'motion';
import { range } from 'es-toolkit';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { ActorColor, getActorColor } from '../../utils/actor-colors';
import {
  ACTOR_FLIP_ATTR,
  ActorPose,
  animateActorFlip,
  getActorPose,
} from '../../utils/actor-flip';
import { emptyPosition } from '../../utils/board';
import { getIsDocumentVisible } from '../../utils/hooks/use-is-document-visible';
import { usePressOutside } from '../../utils/hooks/use-press-outside';
import style from './style.module.scss';
import { FlexCenter } from '../flex-center';
import { BoardSelection, isActorSelection } from '../../utils/selection';
import { ValueOf } from '../../utils/types';
import { Actor, ActorCorners } from '../actor';
import { ActorFormation, SpaceLayer } from '../space-layer';

export const MOVE_INDICATOR_ANIMATE_DURATION = 0.2;

const ACTOR_CORNERS = ActorCorners.SQUARER;

const BOARD_FLIP_ATTR = 'data-flip-board';
const INDICATOR_ATTR = 'data-animate-indicator';

const EMPTY_POSITION = emptyPosition();

const getActorElements = () =>
  Array.from(document.querySelectorAll(`[${ACTOR_FLIP_ATTR}]`)).map(
    (element) => ({
      element,
      color: element.getAttribute(ACTOR_FLIP_ATTR) as ActorColor,
    }),
  );

const finishBoardAnimations = () => {
  document
    .querySelector(`[${BOARD_FLIP_ATTR}]`)
    ?.getAnimations({ subtree: true })
    .filter(
      (animation) => animation.effect?.getComputedTiming().endTime !== Infinity,
    )
    .forEach((animation) => animation.finish());
};

export const SquareRegionType = {
  TOP: 'top',
  BOTTOM: 'bottom',
  LEFT: 'left',
  RIGHT: 'right',
  CENTER: 'center',
} as const;

export type SquareRegionType = ValueOf<typeof SquareRegionType>;

export type SquareMouseEvent = {
  row: number;
  column: number;
  squareIndex: number;
  region: SquareRegionType;
};

type BoardCommonProps = {
  position: Position;
  selection: BoardSelection;
  interactive?: boolean;
  indicatorSquares?: ExpandedBitBoard;
  emphasizedIndicatorSquares?: ExpandedBitBoard;
  indicatorWalls?: WalledBoard;
  onClickRegion?: (event: SquareMouseEvent) => void;
  onMouseEnterRegion?: (event: SquareMouseEvent) => void;
  onMouseLeaveBoard?: () => void;
  metaBoard?: MetaBoardWrapper;
};

type BoardProps = BoardCommonProps & {
  onPressOutsideBoard: () => void;
  formation?: ActorFormation;
};

type BoardRowProps = BoardCommonProps & {
  row: number;
};

type BoardSquareProps = BoardRowProps & {
  column: number;
  squareIndex: number;
};

type BorderSlotProps = Pick<
  BoardSquareProps,
  'row' | 'column' | 'position' | 'indicatorWalls'
>;

type GoalSlotProps = Pick<
  BoardSquareProps,
  'squareIndex' | 'position' | 'selection'
>;

type ActorSlotProps = Pick<
  BoardSquareProps,
  'squareIndex' | 'selection' | 'position'
>;

type IndicatorSlotProps = Pick<
  BoardSquareProps,
  | 'squareIndex'
  | 'selection'
  | 'indicatorSquares'
  | 'emphasizedIndicatorSquares'
>;

type MetaDebugSlotProps = Pick<BoardSquareProps, 'squareIndex' | 'metaBoard'>;

type SquareRegionProps = Pick<
  BoardSquareProps,
  | 'row'
  | 'column'
  | 'squareIndex'
  | 'position'
  | 'interactive'
  | 'indicatorSquares'
  | 'onClickRegion'
  | 'onMouseEnterRegion'
> & { type: SquareRegionType };

// TODO: Get rid of so many queries inside event handlers. Hydrate only the
// first time if needed.

export const SimpleBoard = ({
  position,
  selection,
  interactive,
  indicatorSquares,
  emphasizedIndicatorSquares,
  indicatorWalls,
  onClickRegion,
  onMouseEnterRegion,
  onMouseLeaveBoard,
  onPressOutsideBoard,
  metaBoard,
  formation,
}: BoardProps) => {
  const isInSpace = formation != null && formation !== 'squares';
  const shownPosition = isInSpace ? EMPTY_POSITION : position;

  const actorPoses = useRef(new Map<ActorColor, ActorPose>());

  const captureActorPoses = () => {
    const board = document.querySelector(`[${BOARD_FLIP_ATTR}]`);
    if (!board) {
      return;
    }
    const boardRect = board.getBoundingClientRect();
    actorPoses.current = new Map(
      getActorElements().map(({ element, color }) => [
        color,
        getActorPose(element, boardRect),
      ]),
    );
  };
  captureActorPoses();

  const initMoveIndicatorAnimations = () => {
    return Array.from(document.querySelectorAll(`[${INDICATOR_ATTR}]`)).map(
      (moveIndicator) => {
        const animation = animate(
          moveIndicator,
          { opacity: [0, 1], scale: [0.1, 1] },
          {
            duration: MOVE_INDICATOR_ANIMATE_DURATION,
            easing: 'ease-out',
          },
        );
        animation.pause();
        return animation;
      },
    );
  };

  useLayoutEffect(() => {
    const previousPoses = actorPoses.current;
    captureActorPoses();

    const indicatorAnimations = initMoveIndicatorAnimations();
    const actorFlipAnimations = Promise.allSettled(
      getActorElements().map(({ element, color }) => {
        const first = previousPoses.get(color);
        const last = actorPoses.current.get(color);
        if (!first || !last) {
          return Promise.resolve();
        }
        return animateActorFlip(element, color, first, last);
      }),
    );
    actorFlipAnimations.then(() => {
      indicatorAnimations.forEach((animation) => animation.play());
    });

    // Hidden tabs hold new animations until the tab is shown again.
    if (!getIsDocumentVisible()) {
      finishBoardAnimations();
    }
  }, [
    shownPosition.actor_squares,
    indicatorSquares,
    emphasizedIndicatorSquares,
    selection,
  ]);

  return (
    <div
      {...{ [BOARD_FLIP_ATTR]: true }}
      className={classNames(style.board, {
        [style.fadesIntoSpace]: formation != null,
        [style.isInSpace]: isInSpace,
      })}
      ref={usePressOutside(onPressOutsideBoard)}
      tabIndex={0}
      onMouseLeave={onMouseLeaveBoard}
    >
      {range(16).map((row) => (
        <BoardRow
          {...{
            row,
            position: shownPosition,
            selection,
            interactive,
            indicatorSquares,
            emphasizedIndicatorSquares,
            indicatorWalls,
            onClickRegion,
            onMouseEnterRegion,
            metaBoard,
          }}
        />
      ))}
      <SpaceLayer formation={formation} />
    </div>
  );
};

const BoardRow = ({
  row,
  position,
  selection,
  interactive,
  indicatorSquares,
  emphasizedIndicatorSquares,
  indicatorWalls,
  onClickRegion,
  onMouseEnterRegion,
  metaBoard,
}: BoardRowProps) => {
  return (
    <>
      {range(16).map((column) => (
        <BoardSquare
          {...{
            row,
            column,
            squareIndex: row * 16 + column,
            position,
            selection,
            interactive,
            indicatorSquares,
            emphasizedIndicatorSquares,
            indicatorWalls,
            onClickRegion,
            onMouseEnterRegion,
            metaBoard,
          }}
        />
      ))}
    </>
  );
};

const BoardSquare = ({
  row,
  column,
  squareIndex,
  position,
  selection,
  interactive,
  indicatorSquares,
  emphasizedIndicatorSquares,
  indicatorWalls,
  onClickRegion,
  onMouseEnterRegion,
  metaBoard,
}: BoardSquareProps) => {
  return (
    <div className={style.square}>
      <IndicatorSlot
        {...{
          squareIndex,
          selection,
          interactive,
          indicatorSquares,
          emphasizedIndicatorSquares,
        }}
      />
      <GoalSlot {...{ squareIndex, position, selection, interactive }} />
      <BorderSlot {...{ row, column, position, indicatorWalls }} />
      <ActorSlot {...{ squareIndex, position, selection, interactive }} />
      <MetaDebugSlot {...{ squareIndex, metaBoard }} />
      {Object.values(SquareRegionType).map((type) => {
        return (
          <SquareRegion
            {...{
              type,
              row,
              column,
              squareIndex,
              position,
              interactive,
              indicatorSquares,
              onClickRegion,
              onMouseEnterRegion,
            }}
          />
        );
      })}
    </div>
  );
};

const SquareRegion = ({
  type,
  row,
  column,
  squareIndex,
  position,
  interactive,
  indicatorSquares,
  onClickRegion,
  onMouseEnterRegion,
}: SquareRegionProps) => {
  const isActorHere = position.actor_squares.includes(squareIndex);
  const isIndicatorHere = indicatorSquares?.[squareIndex];
  const selectable =
    isIndicatorHere || (isActorHere && type === SquareRegionType.CENTER);

  const eventPayload = { row, column, squareIndex, region: type };
  const eventProps = {
    onClick:
      interactive && onClickRegion
        ? () => onClickRegion(eventPayload)
        : undefined,
    onMouseEnter:
      interactive && onMouseEnterRegion
        ? () => onMouseEnterRegion(eventPayload)
        : undefined,
  };
  return (
    <div
      className={classNames(style.slot, style.region, style[`region-${type}`], {
        [style['actor-adjusted']]: isActorHere,
        [style.selectable]: interactive && selectable,
      })}
      {...eventProps}
    />
  );
};

const BorderSlot = ({
  row,
  column,
  position,
  indicatorWalls,
}: BorderSlotProps) => {
  const { horizontal, vertical } = position.walled_board;
  const { horizontal: indicatorHorizontal, vertical: indicatorVertical } =
    indicatorWalls ?? {};
  const wallClasses = {
    [style['wall-bottom']]: horizontal[column]![row],
    [style['wall-top']]: horizontal[column]![row - 1],
    [style['wall-right']]: vertical[row]![column],
    [style['wall-left']]: vertical[row]![column - 1],
    [style['wall-bottom-indicator']]: indicatorHorizontal?.[column]?.[row],
    [style['wall-top-indicator']]: indicatorHorizontal?.[column]?.[row - 1],
    [style['wall-right-indicator']]: indicatorVertical?.[row]?.[column],
    [style['wall-left-indicator']]: indicatorVertical?.[row]?.[column - 1],
  };

  return <div className={classNames(style.slot, style.border, wallClasses)} />;
};

const MetaDebugSlot = ({ squareIndex, metaBoard }: MetaDebugSlotProps) => {
  const meta = metaBoard?.squares?.[squareIndex];
  if (meta == null) {
    return <></>;
  }
  return (
    <div className={classNames(style.slot)}>
      <FlexCenter expand>
        <span>{meta}</span>
      </FlexCenter>
    </div>
  );
};

const IndicatorSlot = ({
  squareIndex,
  selection,
  indicatorSquares,
  emphasizedIndicatorSquares,
}: IndicatorSlotProps) => {
  if (!isActorSelection(selection)) {
    return <></>;
  }

  const actorColor = getActorColor(selection);
  const isIndicatorHere = indicatorSquares?.[squareIndex];
  const isEmphasized = emphasizedIndicatorSquares?.[squareIndex];

  if (!isIndicatorHere && !isEmphasized) {
    return <></>;
  }

  return (
    <div
      {...{ [INDICATOR_ATTR]: true }}
      className={classNames(style.slot, {
        [style[`indicator-${actorColor}`]]: isIndicatorHere,
        [style[`indicator-${actorColor}-emphasized`]]: isEmphasized,
      })}
    />
  );
};

const GoalSlot = ({ squareIndex, position, selection }: GoalSlotProps) => {
  const isGoalHere = position.goal === squareIndex;
  if (!isGoalHere) {
    return <></>;
  }

  const isGoalSelected = selection === BoardSelection.GOAL;

  return (
    <div
      className={classNames(style.slot, style.goal, {
        [style.selected]: isGoalSelected,
      })}
    />
  );
};

const ActorSlot = ({ squareIndex, position, selection }: ActorSlotProps) => {
  const actorIndex = position.actor_squares.indexOf(squareIndex);
  const isActorHere = actorIndex !== -1;
  if (!isActorHere) {
    return <></>;
  }

  const actorColor = getActorColor(actorIndex);
  const isSelected = selection === actorIndex;

  return (
    <Actor
      {...{ [ACTOR_FLIP_ATTR]: actorColor }}
      color={actorColor}
      selected={isSelected}
      corners={ACTOR_CORNERS}
      class={classNames(style.slot, style.actor)}
      role="button"
      aria-pressed={isSelected}
      tabindex={0}
      onFocus={() => {
        /* TODO */
      }}
    />
  );
};
