import { useState } from 'react';
import { applyEdit, startEdit, type EditingTile, type Tile, type TilePatch } from './boardTiles';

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
    if (tile) setEditingTile(startEdit(index, tile));
  };

  const updateEditingTile = (fields: TilePatch): void => {
    if (!editingTile) return;
    const { task = editingTile.tile.task, ...numbers } = fields;
    setEditingTile({ ...editingTile, ...numbers, tile: { ...editingTile.tile, task } });
  };

  const saveEditingTile = (): void => {
    const saved = editingTile && applyEdit(editingTile);
    if (!saved) return;
    commit((previous) => previous.map((t, i) => (i === editingTile.index ? saved : t)));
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
