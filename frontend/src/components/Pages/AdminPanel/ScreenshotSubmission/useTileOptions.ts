import { useMemo } from 'react';
import type { BoardTile } from './screenshotTypes';

type IdTile = BoardTile & { id: string };

export interface TileOptions {
  tileOptions: IdTile[];
  /** The board came back with tiles, but none carried an id. */
  boardMissingTileIds: boolean;
  /** Tiles have ids, but none are Drops tiles. */
  boardHasNoDropsTiles: boolean;
}

/**
 * Tiles offered in the tile picker: they must carry an id (the only ones
 * safe to submit a `tileId` for) and be Drops tiles. Kill Count and
 * Experience tiles auto-verify from the hiscores and never go through
 * screenshot review. The two empty-picker reasons are reported separately so
 * the hint does not misdiagnose a board with no Drops tiles as a broken
 * board endpoint.
 */
export function useTileOptions(board: BoardTile[]): TileOptions {
  const idTiles = useMemo(() => board.filter((t): t is IdTile => !!t.id), [board]);
  const tileOptions = useMemo(() => idTiles.filter((t) => t.type === 'Drops'), [idTiles]);

  return {
    tileOptions,
    boardMissingTileIds: board.length > 0 && idTiles.length === 0,
    boardHasNoDropsTiles: idTiles.length > 0 && tileOptions.length === 0,
  };
}
