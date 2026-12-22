import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { Chip, Stack, TableCell, TableRow, Tooltip, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import type { PlayerStat } from './bingoOverviewTypes';
import { formatDateTime } from './formatDateTime';
import { valueOrFallback } from './valueOrFallback';

function StaleRsnFlag({ staleSince }: { staleSince: string | null }): ReactElement {
  const verified = staleSince ? ` — last verified on ${formatDateTime(staleSince)}` : '';
  return (
    <Tooltip
      title={`RSN may have changed${verified}. A hiscore lookup for this name recently failed.`}
      arrow
    >
      <WarningAmberIcon
        fontSize="small"
        sx={{ color: 'warning.main' }}
        aria-label="RSN may have changed"
      />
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
