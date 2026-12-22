import SyncIcon from '@mui/icons-material/Sync';
import { alpha } from '@mui/material/styles';
import { Button, CircularProgress, Stack } from '@mui/material';
import type { ReactElement } from 'react';
import { appColors } from '../../../../layout/Theme';
import type { BingoOverviewState } from './useBingoOverview';

const refreshButtonSx = {
  color: appColors.accent,
  borderColor: appColors.accent,
  '&:hover': { borderColor: appColors.accent, bgcolor: alpha(appColors.accent, 0.08) },
};

export function OverviewControls({ state }: { state: BingoOverviewState }): ReactElement {
  const { refreshingStats, refreshAllStats, isComplete, setEndDialogOpen } = state;
  return (
    <Stack direction="row" spacing={2} sx={{ alignSelf: 'flex-end' }}>
      <Button
        variant="outlined"
        disabled={refreshingStats}
        startIcon={
          refreshingStats ? <CircularProgress size={16} sx={{ color: 'inherit' }} /> : <SyncIcon />
        }
        onClick={refreshAllStats}
        sx={refreshButtonSx}
      >
        {refreshingStats ? 'Refreshing…' : 'Refresh Player Stats'}
      </Button>
      {!isComplete && (
        <Button variant="outlined" color="error" onClick={() => setEndDialogOpen(true)}>
          End Bingo Early
        </Button>
      )}
    </Stack>
  );
}
