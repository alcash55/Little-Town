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
  setSubmitted: (submitted: boolean) => void;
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
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submitBoard = async (): Promise<void> => {
    setSubmitError(null);
    // A new attempt supersedes the last result; otherwise a failed save shows
    // under the previous save's success banner.
    setSubmitted(false);
    try {
      const outcome = await sendBoard({ board, isExisting: isExistingBoard });
      if (!outcome.ok) {
        setSubmitError(outcome.message);
        return;
      }
      setSubmitted(true);
      onSaved();
      clearDraft(bingoId);
    } catch (error) {
      setSubmitError('An unexpected error occurred. Please try again.');
      console.error('Unable to save board', { error });
    }
  };

  const resetSubmit = (): void => {
    setSubmitted(false);
    setSubmitError(null);
  };

  return { submitted, setSubmitted, submitError, submitBoard, resetSubmit };
}
