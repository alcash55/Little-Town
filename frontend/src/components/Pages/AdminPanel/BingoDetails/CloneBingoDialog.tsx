import type { ReactElement } from 'react';
import { Dialog } from '@mui/material';
import { CloneBingoForm, type CloneInput } from './CloneBingoForm';

export type CloneBingoDialogProps = {
  open: boolean;
  sourceBingoName: string;
  cloning: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (input: CloneInput) => void;
};

/**
 * Name + start/end date form for the "Clone Board Into New Draft" control
 * (TEAM-BRIEF.md Sprint 17, Track B1 #3). Copies board tiles only — the
 * dialog text says as much so the admin doesn't expect teams/players/
 * submissions to come along.
 *
 * The form lives in a child that MUI unmounts when the dialog closes, so
 * every open starts from a fresh form seeded with a sensible default name
 * (same pattern as DeleteBingoDialog).
 */
export function CloneBingoDialog({
  open,
  sourceBingoName,
  cloning,
  error,
  onClose,
  onConfirm,
}: CloneBingoDialogProps): ReactElement {
  return (
    <Dialog
      open={open}
      onClose={cloning ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby="clone-bingo-dialog-title"
    >
      <CloneBingoForm
        key={sourceBingoName}
        sourceBingoName={sourceBingoName}
        cloning={cloning}
        error={error}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </Dialog>
  );
}
