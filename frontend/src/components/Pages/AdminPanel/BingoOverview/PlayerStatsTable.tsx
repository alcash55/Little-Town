import { Box, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import { textSecondary } from '../TeamDrafter/teamDrafterStyles';
import type { PlayerStat } from './bingoOverviewTypes';
import { PlayerStatRow } from './PlayerStatRow';

const HEADERS = ['Player', 'Team', 'Tiles', 'Points', 'Last Seen', 'Side Accounts'] as const;

export type PlayerStatsTableProps = {
  playerStats: PlayerStat[];
};

/**
 * Per-player table — kept a table, not a chart, per dataviz's form guidance:
 * more than a handful of rows that each individually carry meaning belongs in
 * a table (or table + chart), not more colors crammed into a plot.
 */
export function PlayerStatsTable({ playerStats }: PlayerStatsTableProps): ReactElement {
  if (playerStats.length === 0) {
    return <Typography sx={{ p: 2, color: textSecondary }}>No player data yet.</Typography>;
  }

  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            {HEADERS.map((h) => (
              <TableCell key={h} sx={{ fontWeight: 600, fontSize: 12, textTransform: 'uppercase' }}>
                {h}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {playerStats.map((p) => (
            <PlayerStatRow key={p.rsn} stat={p} />
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}
