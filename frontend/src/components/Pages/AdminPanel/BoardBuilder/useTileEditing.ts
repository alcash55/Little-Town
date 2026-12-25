import { useState } from 'react';
import {
  isValidPoints,
  patchTile,
  type EditingTile,
  type Tile,
  type TilePatch,
} from './boardTiles';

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
    if (tile) setEditingTile({ index, tile: { ...tile }, points: tile.points });
  };

  const updateEditingTile = (fields: TilePatch): void => {
    if (!editingTile) return;
    setEditingTile({
      ...editingTile,
      tile: patchTile(editingTile.tile, fields),
      points: fields.points === undefined ? editingTile.points : fields.points,
    });
  };

  const saveEditingTile = (): void => {
    if (!editingTile || !isValidPoints(editingTile.points)) return;
    const saved = { ...editingTile.tile, points: editingTile.points };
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
