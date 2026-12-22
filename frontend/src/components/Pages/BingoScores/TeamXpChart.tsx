import { Box } from '@mui/material';
import { LineChart } from '@mui/x-charts/LineChart';
import { appColors } from '../../../layout/Theme';
import type { ScoresChart } from './buildScoresChart';

const compactXp = new Intl.NumberFormat(undefined, {
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function TeamXpChart({ dates, series }: ScoresChart): React.JSX.Element {
  return (
    <Box sx={{ width: '100%', overflowX: 'auto' }}>
      <LineChart
        height={400}
        xAxis={[
          {
            data: dates,
            // 'point' scale => exactly one evenly-spaced tick per data point.
            // A continuous 'time' scale generated extra sub-day ticks that
            // duplicated the same "Jul 23" label multiple times in a row.
            scaleType: 'point',
            valueFormatter: (date: Date) =>
              date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          },
        ]}
        yAxis={[
          {
            min: 0,
            valueFormatter: (value: number) => compactXp.format(value),
          },
        ]}
        series={series}
        grid={{ horizontal: true }}
        sx={{
          '& .MuiChartsAxis-tickLabel': { fill: appColors.textSecondary },
          '& .MuiChartsAxis-line': { stroke: appColors.subtleBorder },
          '& .MuiChartsAxis-tick': { stroke: appColors.subtleBorder },
          '& .MuiChartsLegend-series text': { fill: appColors.textPrimary },
          '& .MuiChartsGrid-line': { stroke: 'rgba(255,255,255,0.08)' },
        }}
      />
    </Box>
  );
}
