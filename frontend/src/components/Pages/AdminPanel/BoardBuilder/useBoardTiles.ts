import { useCallback } from 'react';
import { clearDraft, saveDraft } from './boardBuilderApi';
import type { Tile } from './boardTiles';
import { useTileEditing, type TileEditingState } from './useTileEditing';

interface Options {
  board: Tile[];
  setBoard: (update: (previous: Tile[]) => Tile[]) => void;
  bingoId: string | null;
}

export interface BoardTilesState extends TileEditingState {
  addTile: (tile: Tile) => void;
  removeTile: (tile: Tile) => void;
  reorderTiles: (oldIndex: number, newIndex: number) => void;
  clearTiles: () => void;
}

/** Board edits. Every change is mirrored to the local draft so a reload keeps it. */
export function useBoardTiles({ board, setBoard, bingoId }: Options): BoardTilesState {
  const commit = useCallback(
    (change: (tiles: Tile[]) => Tile[]) =>
      setBoard((previous) => {
        const updated = change(previous);
        saveDraft(bingoId, updated);
        return updated;
      }),
    [setBoard, bingoId],
  );

  const addTile = (tile: Tile): void => commit((previous) => [...previous, tile]);

  const removeTile = (tileToRemove: Tile): void => {
    const idx = board.indexOf(tileToRemove);
    if (idx === -1) return;
    const updated = board.filter((_, i) => i !== idx);
    saveDraft(bingoId, updated);
    setBoard(() => updated);
  };

  const reorderTiles = useCallback(
    (oldIndex: number, newIndex: number) =>
      commit((previous) => {
        const updated = [...previous];
        const moved = updated.splice(oldIndex, 1);
        updated.splice(newIndex, 0, ...moved);
        return updated;
      }),
    [commit],
  );

  const clearTiles = (): void => {
    setBoard(() => []);
    clearDraft(bingoId);
  };

  return {
    addTile,
    removeTile,
    reorderTiles,
    clearTiles,
    ...useTileEditing({ board, commit }),
  };
}
