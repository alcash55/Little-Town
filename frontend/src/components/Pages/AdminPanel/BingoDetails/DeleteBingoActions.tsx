import type { ReactElement } from 'react';
import { Button, DialogActions } from '@mui/material';
import { appColors } from '../../../../layout/Theme';

interface Props {
  deleting: boolean;
  canDelete: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteBingoActions({ deleting, canDelete, onClose, onConfirm }: Props): ReactElement {
  return (
    <DialogActions sx={{ px: 3, pb: 2.5 }}>
      <Button onClick={onClose} disabled={deleting} sx={{ color: appColors.textSecondary }}>
        Cancel
      </Button>
      <Button onClick={onConfirm} disabled={!canDelete || deleting} variant="contained" color="error">
        {deleting ? 'Deleting…' : 'Delete Bingo'}
      </Button>
    </DialogActions>
  );
}
