import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { Box, Chip, Stack, TableCell, TableRow, Tooltip, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import { appColors } from '../../../../layout/Theme';
import type { PlayerStat } from './bingoOverviewTypes';
import { formatDateTime } from './formatDateTime';
import { valueOrFallback } from './valueOrFallback';

function StaleRsnFlag({ staleSince }: { staleSince: string | null }): ReactElement {
  const verified = staleSince ? ` — last verified on ${formatDateTime(staleSince)}` : '';
  return (
    // The span takes focus because an svg cannot, and MUI opens a tooltip on
    // focus only for a focusable child. describeChild turns the date detail
    // into a description, since a name alone would drop it.
    <Tooltip
      describeChild
      title={`RSN may have changed${verified}. A hiscore lookup for this name recently failed.`}
      arrow
    >
      <Box
        component="span"
        role="img"
        aria-label="RSN may have changed"
        tabIndex={0}
        sx={{
          display: 'inline-flex',
          p: '2px',
          borderRadius: 0.5,
          outline: 'none',
          '&:focus-visible': { boxShadow: `0 0 0 2px ${appColors.accent}` },
        }}
      >
        <WarningAmberIcon fontSize="small" aria-hidden sx={{ color: 'warning.main' }} />
      </Box>
    </Tooltip>
  );
}

function SideAccountChips({ accounts }: { accounts: string[] }): ReactElement {
  if (accounts.length === 0) return <Typography variant="body2">—</Typography>;
  return (
    <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap' }}>
      {accounts.map((acc) => (
        <Chip key={acc} label={acc} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.08)' }} />
      ))}
    </Stack>
  );
}

export function PlayerStatRow({ stat }: { stat: PlayerStat }): ReactElement {
  return (
    <TableRow>
      <TableCell>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Typography variant="body2">{stat.rsn}</Typography>
          {stat.rsnStale && <StaleRsnFlag staleSince={stat.rsnStaleSince} />}
        </Stack>
      </TableCell>
      <TableCell>
        <Typography variant="body2">{valueOrFallback(stat.teamName, '—')}</Typography>
      </TableCell>
      <TableCell>
        <Typography variant="body2">{stat.tilesCompleted}</Typography>
      </TableCell>
      <TableCell>
        <Typography variant="body2">{stat.totalPoints}</Typography>
      </TableCell>
      <TableCell>
        <Typography variant="body2">{formatDateTime(stat.lastSeen)}</Typography>
      </TableCell>
      <TableCell>
        <SideAccountChips accounts={stat.sideAccounts} />
      </TableCell>
    </TableRow>
  );
}
