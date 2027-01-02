import { useState, type ReactElement } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { appColors } from '../../../../layout/Theme';
import { outlinedButtonSx } from './teamDrafterStyles';

interface Props {
  disabled: boolean;
  onReset: () => void;
}

/** Asks first: a reset clears saved teams for every admin, even mid-bingo, and has no undo. */
export function ResetTeamsButton({ disabled, onReset }: Props): ReactElement {
  const [open, setOpen] = useState(false);
  const close = (): void => setOpen(false);
  const confirm = (): void => {
    close();
    onReset();
  };

  return (
    <>
      <Button
        variant="outlined"
        color="error"
        disabled={disabled}
        onClick={() => setOpen(true)}
        sx={{ minWidth: 140, width: { xs: 'auto', sm: 180 }, ...outlinedButtonSx }}
      >
        Reset Teams
      </Button>
      <Dialog
        open={open}
        onClose={close}
        maxWidth="xs"
        fullWidth
        aria-labelledby="reset-teams-dialog-title"
        aria-describedby="reset-teams-dialog-text"
      >
        <DialogTitle id="reset-teams-dialog-title">Are you sure?</DialogTitle>
        <DialogContent>
          <DialogContentText id="reset-teams-dialog-text" sx={{ color: appColors.textSecondary }}>
            This takes every player except captains off their team, even if the bingo is running. It
            cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button autoFocus onClick={close} sx={{ color: appColors.textSecondary }}>
            Cancel
          </Button>
          <Button onClick={confirm} variant="contained" color="error">
            Yes, reset teams
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
