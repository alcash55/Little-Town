import type { ReactElement } from 'react';
import { Dialog } from '@mui/material';
import { DeleteBingoForm } from './DeleteBingoForm';

export type DeleteBingoDialogProps = {
  open: boolean;
  bingoName: string;
  deleting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (typedName: string) => void;
};

/**
 * Typed-name confirmation for the "Delete Bingo" control (TEAM-BRIEF.md
 * Sprint 17, Track B1 #2) — the only destructive endpoint in the app. The
 * Delete button stays disabled until the typed text is an EXACT match for
 * the bingo's name (case-sensitive, no trimming) — that exact text is what
 * gets sent as the `X-Confirm-Delete` header, never auto-filled.
 *
 * The input lives in a child that MUI unmounts when the dialog closes, so
 * every open starts empty.
 */
export function DeleteBingoDialog({
  open,
  bingoName,
  deleting,
  error,
  onClose,
  onConfirm,
}: DeleteBingoDialogProps): ReactElement {
  return (
    <Dialog
      open={open}
      onClose={deleting ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby="delete-bingo-dialog-title"
    >
      <DeleteBingoForm
        bingoName={bingoName}
        deleting={deleting}
        error={error}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </Dialog>
  );
}
