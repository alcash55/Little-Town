import { useState } from 'react';
import {
  buildTile,
  DEFAULT_TILE_TYPE,
  TILE_TYPE_OPTIONS,
  type Tile,
  type TileTypeOption,
} from './boardTiles';

export interface TileFormState {
  tilesTypeOptions: TileTypeOption[];
  tileType: TileTypeOption;
  setTileType: (option: TileTypeOption) => void;
  tileTask: string;
  setTileTask: (task: string) => void;
  tilePoints: number | undefined;
  setTilePoints: (points: number | undefined) => void;
  tileKillCount: number | undefined;
  setTileKillCount: (count: number | undefined) => void;
  tileExperience: number | undefined;
  setTileExperience: (experience: number | undefined) => void;
  tileDropsAmount: number | undefined;
  setTileDropsAmount: (amount: number | undefined) => void;
  isTileValid: boolean;
  /** The tile the form currently describes, or null while it is incomplete. */
  currentTile: Tile | null;
  // Clears only the current tile form inputs, not the whole board.
  clearTileForm: () => void;
}

export function useTileForm(): TileFormState {
  const [tileType, setTileType] = useState<TileTypeOption>(DEFAULT_TILE_TYPE);
  const [tileTask, setTileTask] = useState('');
  const [tilePoints, setTilePoints] = useState<number | undefined>();
  const [tileKillCount, setTileKillCount] = useState<number | undefined>();
  const [tileExperience, setTileExperience] = useState<number | undefined>();
  const [tileDropsAmount, setTileDropsAmount] = useState<number | undefined>();

  const currentTile = buildTile({
    type: tileType.name,
    task: tileTask,
    points: tilePoints,
    killCount: tileKillCount,
    experience: tileExperience,
    dropsAmount: tileDropsAmount,
  });

  const clearTileForm = (): void => {
    setTileTask('');
    setTilePoints(undefined);
    setTileKillCount(undefined);
    setTileExperience(undefined);
    setTileDropsAmount(undefined);
    setTileType(DEFAULT_TILE_TYPE);
  };

  return {
    tilesTypeOptions: TILE_TYPE_OPTIONS,
    tileType,
    setTileType,
    tileTask,
    setTileTask,
    tilePoints,
    setTilePoints,
    tileKillCount,
    setTileKillCount,
    tileExperience,
    setTileExperience,
    tileDropsAmount,
    setTileDropsAmount,
    isTileValid: currentTile !== null,
    currentTile,
    clearTileForm,
  };
}
