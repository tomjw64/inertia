import { ExpandedBitBoard, Square } from 'inertia-core';

export const empty = () => {
  return Array(256).fill(false) as ExpandedBitBoard;
};

export const union = (bitboards: ExpandedBitBoard[]) => {
  return bitboards.reduce((acc, bitboard) =>
    acc.map((occupied, square) => occupied || bitboard[square]!),
  );
};

export const fromSquares = (squares: Square[]) => {
  const board = empty();
  for (const square of squares) {
    board[square] = true;
  }
  return board;
};

export const removeSquares = (
  bitboard: ExpandedBitBoard,
  squares: Square[],
) => {
  const removed = new Set(squares);
  return bitboard.map((occupied, square) => occupied && !removed.has(square));
};
