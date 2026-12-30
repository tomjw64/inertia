import { WallGrid, WalledBoard, Position } from 'inertia-core';
import { range } from 'es-toolkit';

export const emptyBoard = (): WalledBoard => {
  const vertical = range(16).map(() => Array(15).fill(false)) as WallGrid;
  const horizontal = range(16).map(() => Array(15).fill(false)) as WallGrid;
  return {
    vertical,
    horizontal,
  };
};

export const defaultPositionBytes = () =>
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAgP_';

export const emptyPosition = (): Position => {
  return {
    walled_board: emptyBoard(),
    goal: -1,
    actor_squares: [-1, -1, -1, -1],
  };
};

export const defaultPosition = (): Position => {
  return {
    walled_board: emptyBoard(),
    goal: 255,
    actor_squares: [0, 1, 2, 3],
  };
};
