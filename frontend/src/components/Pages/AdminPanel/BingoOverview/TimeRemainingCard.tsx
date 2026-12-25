import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { Card, CardContent, Stack, Typography } from '@mui/material';
import { useMemo } from 'react';
import type { ReactElement } from 'react';
import { appColors } from '../../../../layout/Theme';
import { Countdown } from '../../../Countdown/Countdown';
import { formatDateTime } from './formatDateTime';

interface TimeRemainingCardProps {
  endDate: string;
  isComplete: boolean;
}

/** A completed bingo has nothing left to count down to, so it shows the end time instead. */
export function TimeRemainingCard({ endDate, isComplete }: TimeRemainingCardProps): ReactElement {
  // Memoized so Countdown's effect only re-fires when the date changes.
  const endDateObj = useMemo(() => (endDate ? new Date(endDate) : new Date()), [endDate]);

  if (isComplete) {
    return (
      <Card sx={{ width: '100%' }}>
        <CardContent>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <AccessTimeIcon sx={{ color: appColors.accent }} />
            <Typography variant="body1">This bingo ended {formatDateTime(endDate)}.</Typography>
          </Stack>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card sx={{ width: '100%' }}>
      <CardContent>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
          <AccessTimeIcon sx={{ color: appColors.accent }} />
          <Typography variant="h3" component="h2" sx={{ fontSize: 18 }}>
            Time Remaining
          </Typography>
        </Stack>
        <Countdown targetDate={endDateObj} label="" />
      </CardContent>
    </Card>
  );
}
