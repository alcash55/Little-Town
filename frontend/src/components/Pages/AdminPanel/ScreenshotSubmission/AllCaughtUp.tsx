import type { ReactElement } from 'react';
import { Stack, Typography } from '@mui/material';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import { textSecondary } from '../TeamDrafter/teamDrafterStyles';
import { appColors } from '../../../../layout/Theme';

/** Empty state for a pending queue with nothing in it. */
export function AllCaughtUp(): ReactElement {
  return (
    <Stack
      spacing={1.5}
      sx={{
        alignItems: 'center',
        textAlign: 'center',
        width: '100%',
        py: 8,
        color: textSecondary,
      }}
    >
      <TaskAltIcon sx={{ fontSize: 56, color: appColors.accent }} />
      <Typography variant="h3" component="h2" sx={{ fontSize: 20, color: appColors.textPrimary }}>
        All caught up
      </Typography>
      <Typography variant="body2" sx={{ color: textSecondary, maxWidth: 360 }}>
        No drop screenshots are waiting for review right now. New submissions from Discord will show
        up here automatically — this page polls every 45 seconds.
      </Typography>
    </Stack>
  );
}
