import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { Card, CardContent, CardHeader, Chip, Divider, Stack, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import type { BingoConfig } from '../BingoDetails/useBingoDetails';
import { formatDateTime } from './formatDateTime';
import { InfoRow } from './InfoRow';

interface PlannedSummaryCardProps {
  bingo: BingoConfig;
  boardLabel: string;
}

function StatusChip({ status }: { status: string | undefined }): ReactElement {
  const planned = status === 'planned';
  return (
    <Chip
      label={planned ? 'Upcoming' : (status ?? 'Draft')}
      size="small"
      sx={{
        bgcolor: planned ? 'rgba(255, 214, 0, 0.15)' : 'rgba(255, 140, 0, 0.15)',
        color: planned ? '#FFD600' : '#FF8C00',
        textTransform: 'capitalize',
      }}
    />
  );
}

export function PlannedSummaryCard({ bingo, boardLabel }: PlannedSummaryCardProps): ReactElement {
  return (
    <Card sx={{ width: '100%' }}>
      <CardHeader
        title={
          <Typography variant="h3" sx={{ fontSize: 22 }}>
            {bingo.name}
          </Typography>
        }
        subheader={<StatusChip status={bingo.status} />}
        slotProps={{ subheader: { sx: { py: 1.5 } } }}
      />
      <CardContent>
        <Stack spacing={1.5} divider={<Divider />}>
          <InfoRow
            icon={<CalendarTodayIcon fontSize="small" />}
            label="Starts"
            value={formatDateTime(bingo.startDate)}
          />
          <InfoRow
            icon={<CalendarTodayIcon fontSize="small" />}
            label="Ends"
            value={formatDateTime(bingo.endDate)}
          />
          <InfoRow icon={<EmojiEventsIcon fontSize="small" />} label="Board" value={boardLabel} />
        </Stack>
      </CardContent>
    </Card>
  );
}
