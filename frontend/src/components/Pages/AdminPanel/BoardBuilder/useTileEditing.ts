import { useState } from 'react';
import { patchTile, type EditingTile, type Tile, type TilePatch } from './boardTiles';

interface Options {
  board: Tile[];
  commit: (change: (tiles: Tile[]) => Tile[]) => void;
}

export interface TileEditingState {
  editingTile: EditingTile | null;
  startEditingTile: (index: number) => void;
  updateEditingTile: (fields: TilePatch) => void;
  saveEditingTile: () => void;
  cancelEditingTile: () => void;
}

export function useTileEditing({ board, commit }: Options): TileEditingState {
  const [editingTile, setEditingTile] = useState<EditingTile | null>(null);

  const startEditingTile = (index: number): void => {
    const tile = board.at(index);
    if (tile) setEditingTile({ index, tile: { ...tile } });
  };

  const updateEditingTile = (fields: TilePatch): void => {
    if (editingTile) setEditingTile({ ...editingTile, tile: patchTile(editingTile.tile, fields) });
  };

  const saveEditingTile = (): void => {
    if (!editingTile) return;
    commit((previous) => previous.map((t, i) => (i === editingTile.index ? editingTile.tile : t)));
    setEditingTile(null);
  };

  return {
    editingTile,
    startEditingTile,
    updateEditingTile,
    saveEditingTile,
    cancelEditingTile: () => setEditingTile(null),
  };
}
