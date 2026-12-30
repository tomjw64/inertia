import { getActorIndex } from './actor-colors';
import { ValueOf } from './types';

export const BoardSelection = {
  GOAL: -2,
  NONE: -1,
  RED: getActorIndex('red'),
  BLUE: getActorIndex('blue'),
  GREEN: getActorIndex('green'),
  YELLOW: getActorIndex('yellow'),
} as const;

export type BoardSelection = ValueOf<typeof BoardSelection>;

export const isActorSelection = (
  selection: BoardSelection,
): selection is 0 | 1 | 2 | 3 => {
  return selection >= 0;
};
