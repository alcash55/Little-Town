import { Stack, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import { appColors } from '../../../../layout/Theme';
import { textSecondary } from '../TeamDrafter/teamDrafterStyles';
import type { ConflictWindow, PlayerConflict } from './bingoOverviewTypes';

function formatRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const dateOpts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  const timeOpts: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
  return `${start.toLocaleDateString(undefined, dateOpts)} ${start.toLocaleTimeString(
    undefined,
    timeOpts,
  )} → ${end.toLocaleDateString(undefined, dateOpts)} ${end.toLocaleTimeString(
    undefined,
    timeOpts,
  )}`;
}

interface ConflictWindowRowProps {
  conflict: PlayerConflict;
  window: ConflictWindow;
}

export function ConflictWindowRow({ conflict, window: w }: ConflictWindowRowProps): ReactElement {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: 'center',
        flexWrap: 'wrap',
        fontSize: 13,
        color: appColors.textPrimary,
        bgcolor: 'rgba(255,255,255,0.04)',
        borderRadius: 1,
        px: 1,
        py: 0.5,
      }}
    >
      <Typography variant="body2" sx={{ color: textSecondary, minWidth: 210 }}>
        {formatRange(w.start, w.end)}
      </Typography>
      <Typography variant="body2">
        {conflict.rsn}: +{w.mainXpGained.toLocaleString()} xp
      </Typography>
      <Typography variant="body2">
        {conflict.sideRsn}: +{w.sideXpGained.toLocaleString()} xp
      </Typography>
    </Stack>
  );
}
