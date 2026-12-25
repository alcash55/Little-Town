import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { ReactElement } from 'react';
import { appColors } from '../../../../layout/Theme';
import type { BingoOverviewState } from './useBingoOverview';

interface EndBingoDialogProps {
  bingoName: string;
  state: BingoOverviewState;
}

function ConfirmNameField({ bingoName, state }: EndBingoDialogProps): ReactElement {
  const { endConfirmName, setEndConfirmName, endNameMatches } = state;
  const mismatch = endConfirmName.length > 0 && !endNameMatches;
  return (
    <TextField
      autoFocus
      fullWidth
      placeholder={bingoName}
      value={endConfirmName}
      onChange={(e) => setEndConfirmName(e.target.value)}
      error={mismatch}
      helperText={mismatch ? 'Name does not match' : ' '}
      sx={{ '& .MuiFormHelperText-root': { color: 'error.light' } }}
    />
  );
}

function EndBingoActions({
  close,
  state,
}: {
  close: () => void;
  state: BingoOverviewState;
}): ReactElement {
  const { endNameMatches, ending, endBingo } = state;
  return (
    <DialogActions sx={{ borderTop: '1px solid rgba(255,255,255,0.08)', px: 3, pb: 2 }}>
      <Button onClick={close}>Cancel</Button>
      <Button
        variant="outlined"
        color="error"
        disabled={!endNameMatches || ending}
        startIcon={ending ? <CircularProgress size={16} sx={{ color: 'inherit' }} /> : undefined}
        onClick={endBingo}
      >
        {ending ? 'Ending…' : 'End Bingo'}
      </Button>
    </DialogActions>
  );
}

const paperSx = {
  backgroundColor: '#1a1a1a',
  backgroundImage: 'none',
  border: `1px solid ${appColors.subtleBorder}`,
};

export function EndBingoDialog({ bingoName, state }: EndBingoDialogProps): ReactElement {
  const { endDialogOpen, setEndDialogOpen, setEndConfirmName, endError } = state;
  const close = (): void => {
    setEndDialogOpen(false);
    setEndConfirmName('');
  };

  return (
    <Dialog
      open={endDialogOpen}
      onClose={close}
      maxWidth="xs"
      fullWidth
      slotProps={{ paper: { sx: paperSx } }}
    >
      <DialogTitle sx={{ color: '#f44336', fontFamily: "'pacifico', cursive" }}>
        End Bingo Early?
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography variant="body2">
            This will immediately end <strong>{bingoName}</strong> and set the end time to now. This
            cannot be undone.
          </Typography>
          <Typography variant="body2">
            Type <strong>{bingoName}</strong> to confirm.
          </Typography>
          <ConfirmNameField bingoName={bingoName} state={state} />
          {endError && <Alert severity="error">{endError}</Alert>}
        </Stack>
      </DialogContent>
      <EndBingoActions close={close} state={state} />
    </Dialog>
  );
}
