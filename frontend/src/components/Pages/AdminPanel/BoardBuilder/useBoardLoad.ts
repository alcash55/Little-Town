import { useCallback, useEffect, useState } from 'react';
import { loadBoardState, type BoardLoadPatch } from './boardBuilderApi';
import type { Tile } from './boardTiles';

export interface BoardLoadState {
  boardSize: number;
  bingoId: string | null;
  noBingo: boolean;
  boardFromBackend: boolean;
  markBoardSaved: () => void;
  // True when the gating GETs (bingo details / board) 401/403, distinct from
  // "no board built yet" so the page shows a permission-denied state instead
  // of an empty builder that invites creating a duplicate active bingo (prod
  // incident).
  permissionDenied: boolean;
  loadError: string | null;
}

const DEFAULT_BOARD_SIZE = 16;

/** Loads the bingo and its saved board once on mount and hands the board to `setBoard`. */
export function useBoardLoad(setBoard: (board: Tile[]) => void): BoardLoadState {
  const [boardSize, setBoardSize] = useState(DEFAULT_BOARD_SIZE);
  const [boardFromBackend, setBoardFromBackend] = useState(false);
  const [bingoId, setBingoId] = useState<string | null>(null);
  const [noBingo, setNoBingo] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const applyPatch = useCallback(
    (patch: BoardLoadPatch) => {
      if (patch.bingoId) setBingoId(patch.bingoId);
      if (patch.boardSize) setBoardSize(patch.boardSize);
      if (patch.noBingo) setNoBingo(true);
      if (patch.permissionDenied) setPermissionDenied(true);
      if (patch.loadError) setLoadError(patch.loadError);
      if (patch.board) setBoard(patch.board);
      if (patch.boardFromBackend) setBoardFromBackend(true);
    },
    [setBoard],
  );

  useEffect(() => {
    void loadBoardState().then(applyPatch);
  }, [applyPatch]);

  const markBoardSaved = useCallback(() => setBoardFromBackend(true), []);

  return {
    boardSize,
    bingoId,
    noBingo,
    boardFromBackend,
    markBoardSaved,
    permissionDenied,
    loadError,
  };
}
