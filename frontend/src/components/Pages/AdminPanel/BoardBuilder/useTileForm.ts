import { useState } from 'react';
import {
  buildTile,
  DEFAULT_TILE_TYPE,
  TILE_TYPE_OPTIONS,
  type NumberInput,
  type Tile,
  type TileTypeOption,
} from './boardTiles';

export interface TileFormState {
  tilesTypeOptions: TileTypeOption[];
  tileType: TileTypeOption;
  setTileType: (option: TileTypeOption) => void;
  tileTask: string;
  setTileTask: (task: string) => void;
  tilePoints: NumberInput;
  setTilePoints: (points: NumberInput) => void;
  tileKillCount: NumberInput;
  setTileKillCount: (count: NumberInput) => void;
  tileExperience: NumberInput;
  setTileExperience: (experience: NumberInput) => void;
  tileDropsAmount: NumberInput;
  setTileDropsAmount: (amount: NumberInput) => void;
  isTileValid: boolean;
  /** The tile the form currently describes, or null while it is incomplete. */
  currentTile: Tile | null;
  // Clears only the current tile form inputs, not the whole board.
  clearTileForm: () => void;
}

export function useTileForm(): TileFormState {
  const [tileType, setTileType] = useState<TileTypeOption>(DEFAULT_TILE_TYPE);
  const [tileTask, setTileTask] = useState('');
  const [tilePoints, setTilePoints] = useState<NumberInput>();
  const [tileKillCount, setTileKillCount] = useState<NumberInput>();
  const [tileExperience, setTileExperience] = useState<NumberInput>();
  const [tileDropsAmount, setTileDropsAmount] = useState<NumberInput>();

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
