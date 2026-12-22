import type { ReactElement } from 'react';
import { Button, DialogActions } from '@mui/material';
import { appColors } from '../../../../layout/Theme';

interface Props {
  cloning: boolean;
  canSubmit: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function CloneBingoActions({ cloning, canSubmit, onClose, onConfirm }: Props): ReactElement {
  return (
    <DialogActions sx={{ px: 3, pb: 2.5 }}>
      <Button onClick={onClose} disabled={cloning} sx={{ color: appColors.textSecondary }}>
        Cancel
      </Button>
      <Button
        onClick={onConfirm}
        disabled={!canSubmit || cloning}
        variant="contained"
        sx={{
          bgcolor: appColors.accent,
          '&:hover': { bgcolor: appColors.accent, opacity: 0.85 },
        }}
      >
        {cloning ? 'Cloning…' : 'Clone'}
      </Button>
    </DialogActions>
  );
}
