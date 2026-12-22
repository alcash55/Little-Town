import { useMemo } from 'react';
import type { ReactElement } from 'react';
import { Box, Typography } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { appColors } from '../../../../layout/Theme';
import { textSecondary } from '../TeamDrafter/teamDrafterStyles';
import type { PlayerStat, TeamStat } from './bingoOverviewTypes';
import { teamPointRows } from './teamPointRows';

export type TeamPointsChartProps = {
  playerStats: PlayerStat[];
  teamStats: TeamStat[];
};

/**
 * Points scored per team — a magnitude comparison across a handful of
 * categories, so per dataviz's form heuristic this stays a single accent hue
 * (sequential job) rather than a categorical palette: the teams themselves
 * aren't the story, their relative standing is.
 * The rows come from teamPointRows, which prefers team-level stats.
 */
export function TeamPointsChart({ playerStats, teamStats }: TeamPointsChartProps): ReactElement {
  const rows = useMemo(() => teamPointRows(playerStats, teamStats), [playerStats, teamStats]);

  if (rows.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: textSecondary, py: 2 }}>
        No team scores yet.
      </Typography>
    );
  }

  return (
    <Box sx={{ width: '100%', overflowX: 'auto' }}>
      <BarChart
        height={Math.max(180, rows.length * 44 + 48)}
        layout="horizontal"
        hideLegend
        yAxis={[{ scaleType: 'band', data: rows.map((r) => r.team), width: 150 }]}
        xAxis={[{ min: 0, max: Math.max(1, ...rows.map((row) => row.points)), tickMinStep: 1 }]}
        series={[
          {
            data: rows.map((r) => r.points),
            label: 'Points',
            color: appColors.accent,
            barLabel: 'value',
          },
        ]}
        grid={{ vertical: true }}
        margin={{ left: 8, right: 24, top: 12, bottom: 24 }}
        sx={{
          '& .MuiChartsAxis-tickLabel': { fill: textSecondary },
          '& .MuiChartsAxis-line': { stroke: appColors.subtleBorder },
          '& .MuiChartsAxis-tick': { stroke: appColors.subtleBorder },
          '& .MuiChartsGrid-line': { stroke: 'rgba(255,255,255,0.08)' },
          '& .MuiBarLabel-root': { fill: appColors.textPrimary },
        }}
        borderRadius={4}
      />
    </Box>
  );
}
