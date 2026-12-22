import type { BingoBoardState, BingoBoardTile } from './useBingoBoard';

interface BoardGridShape {
  tiles: BingoBoardTile[];
  columns: number;
  rows: number;
  active: boolean;
}

/** Square-ish grid dimensions for the tile count, or the configured board size before tiles load. */
export function describeBoardGrid(board: BingoBoardState | null): BoardGridShape {
  if (!board?.active) return { tiles: [], columns: 1, rows: 1, active: false };
  const { tiles } = board;
  const count = tiles.length > 0 ? tiles.length : board.bingo.boardSize;
  const columns = Math.max(1, Math.round(Math.sqrt(count > 0 ? count : 1)));
  const rows = Math.ceil(tiles.length / columns);
  return { tiles, columns, rows: rows > 0 ? rows : columns, active: true };
}
