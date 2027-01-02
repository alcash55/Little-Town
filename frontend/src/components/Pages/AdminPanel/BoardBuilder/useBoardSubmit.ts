import { useState } from 'react';
import { clearDraft, sendBoard } from './boardBuilderApi';
import type { Tile } from './boardTiles';

interface Options {
  board: Tile[];
  bingoId: string | null;
  isExistingBoard: boolean;
  onSaved: () => void;
}

export interface BoardSubmitState {
  submitted: boolean;
  submitError: string | null;
  submitBoard: () => Promise<void>;
  resetSubmit: () => void;
}

export function useBoardSubmit({
  board,
  bingoId,
  isExistingBoard,
  onSaved,
}: Options): BoardSubmitState {
  // The board the banner belongs to. Any edit makes a new array, so the banner
  // goes away on its own instead of describing a board the admin has changed.
  const [submittedBoard, setSubmittedBoard] = useState<Tile[] | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submitBoard = async (): Promise<void> => {
    setSubmitError(null);
    // A new attempt supersedes the last result; otherwise a failed save shows
    // under the previous save's success banner.
    setSubmittedBoard(null);
    try {
      const outcome = await sendBoard({ board, isExisting: isExistingBoard });
      if (!outcome.ok) {
        setSubmitError(outcome.message);
        return;
      }
      setSubmittedBoard(board);
      onSaved();
      clearDraft(bingoId);
    } catch (error) {
      setSubmitError('An unexpected error occurred. Please try again.');
      console.error('Unable to save board', { error });
    }
  };

  const resetSubmit = (): void => {
    setSubmittedBoard(null);
    setSubmitError(null);
  };

  return { submitted: submittedBoard === board, submitError, submitBoard, resetSubmit };
}
