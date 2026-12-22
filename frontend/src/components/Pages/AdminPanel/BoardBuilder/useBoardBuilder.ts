import { useState } from 'react';
import type { Tile } from './boardTiles';
import { useAutocompleteData, type AutocompleteData } from './useAutocompleteData';
import { useBoardLoad, type BoardLoadState } from './useBoardLoad';
import { useBoardSubmit, type BoardSubmitState } from './useBoardSubmit';
import { useBoardTiles, type BoardTilesState } from './useBoardTiles';
import { useTileForm, type TileFormState } from './useTileForm';

export type { EditingTile, Tile } from './boardTiles';

type TileActions = Omit<BoardTilesState, 'addTile' | 'clearTiles'>;

export type BoardBuilderState = TileFormState &
  AutocompleteData &
  BoardLoadState &
  Omit<BoardSubmitState, 'resetSubmit'> &
  TileActions & {
    board: Tile[];
    isBoardComplete: boolean;
    isExistingBoard: boolean;
    addTile: () => void;
    clearBoard: () => void;
  };

export function useBoardBuilder(): BoardBuilderState {
  const form = useTileForm();
  const data = useAutocompleteData();
  const [board, setBoard] = useState<Tile[]>([]);
  const load = useBoardLoad(setBoard);
  const tiles = useBoardTiles({ board, setBoard, bingoId: load.bingoId });
  const { resetSubmit, ...submit } = useBoardSubmit({
    board,
    bingoId: load.bingoId,
    isExistingBoard: load.boardFromBackend,
    onSaved: load.markBoardSaved,
  });
  const { currentTile, clearTileForm } = form;

  const addTile = (): void => {
    if (!currentTile) return;
    tiles.addTile(currentTile);
    clearTileForm();
  };

  const clearBoard = (): void => {
    clearTileForm();
    tiles.clearTiles();
    resetSubmit();
  };

  return {
    ...form,
    ...data,
    ...load,
    ...submit,
    ...tiles,
    board,
    isBoardComplete: board.length === load.boardSize,
    isExistingBoard: load.boardFromBackend,
    addTile,
    clearBoard,
  };
}
