import type { ReactElement, ReactNode } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import { darkTheme } from '../../../../layout/Theme/darkTheme';
import { outlinedButtonSx, subtleBorder, textPrimary, textSecondary } from './teamDrafterStyles';

const dialogPaperSx = { backgroundColor: darkTheme.palette.background.paper, color: textPrimary };

export interface ClaimDialogConfirm {
  color: 'error' | 'success';
  label: string;
  busyLabel: string;
  busy: boolean;
  disabled?: boolean;
  onClick: () => void;
}

interface ClaimDialogShellProps {
  title: string;
  error: string | null;
  onClose: () => void;
  confirm: ClaimDialogConfirm;
  children: ReactNode;
}

/** Shared frame for the release and reassign claim dialogs. */
export function ClaimDialogShell(props: ClaimDialogShellProps): ReactElement {
  const { title, error, onClose, confirm, children } = props;
  return (
    <Dialog
      open
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{ paper: { sx: dialogPaperSx } }}
    >
      <DialogTitle sx={{ fontFamily: "'pacifico', cursive", color: textPrimary }}>
        {title}
      </DialogTitle>
      <DialogContent dividers sx={{ borderColor: 'rgba(255,255,255,0.12)' }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {children}
      </DialogContent>
      <DialogActions sx={{ borderTop: '1px solid rgba(255,255,255,0.12)' }}>
        <Button
          variant="outlined"
          onClick={onClose}
          disabled={confirm.busy}
          sx={{ color: textSecondary, borderColor: subtleBorder, ...outlinedButtonSx }}
        >
          Cancel
        </Button>
        <Button
          variant="outlined"
          color={confirm.color}
          disabled={confirm.busy || confirm.disabled}
          startIcon={confirm.busy ? <CircularProgress size={16} /> : undefined}
          onClick={confirm.onClick}
          sx={outlinedButtonSx}
        >
          {confirm.busy ? confirm.busyLabel : confirm.label}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
