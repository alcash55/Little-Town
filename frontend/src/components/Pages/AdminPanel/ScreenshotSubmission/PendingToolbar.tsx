import type { ReactElement } from 'react';
import { alpha } from '@mui/material/styles';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import SyncIcon from '@mui/icons-material/Sync';
import { textSecondary } from '../TeamDrafter/teamDrafterStyles';
import { appColors } from '../../../../layout/Theme';

interface PendingToolbarProps {
  pendingCount: number;
  refreshing: boolean;
  onRefresh: () => void;
}

function pendingSummary(count: number): string {
  if (count === 0) return ' ';
  const noun = count > 1 ? 'screenshots' : 'screenshot';
  return `${count} drop ${noun} pending review — assign a tile, team, and player, then approve or deny.`;
}

/** The pending count line and the manual refresh button. */
export function PendingToolbar({
  pendingCount,
  refreshing,
  onRefresh,
}: PendingToolbarProps): ReactElement {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 1,
        width: '100%',
      }}
    >
      <Typography variant="body2" sx={{ color: textSecondary, minWidth: 0 }}>
        {pendingSummary(pendingCount)}
      </Typography>
      <Button
        variant="outlined"
        size="small"
        disabled={refreshing}
        startIcon={
          refreshing ? (
            <CircularProgress size={16} sx={{ color: appColors.accent }} />
          ) : (
            <SyncIcon />
          )
        }
        onClick={onRefresh}
        sx={{
          flexShrink: 0,
          color: appColors.accent,
          borderColor: appColors.accent,
          '&:hover': { borderColor: appColors.accent, bgcolor: alpha(appColors.accent, 0.08) },
        }}
      >
        {refreshing ? 'Refreshing…' : 'Refresh'}
      </Button>
    </Box>
  );
}
