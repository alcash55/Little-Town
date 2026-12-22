import { useState, useEffect } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { CountdownGauge, type CountdownUnit } from './CountdownGauge';

interface CountdownProps {
  targetDate: Date;
  label?: string;
}

interface Segment {
  value: number;
  unit: CountdownUnit;
  max: number;
}

const SECOND_MS = 1000;
const MINUTE_MS = SECOND_MS * 60;
const HOUR_MS = MINUTE_MS * 60;
const DAY_MS = HOUR_MS * 24;

function remainingMs(targetDate: Date): number {
  return Math.max(0, targetDate.getTime() - Date.now());
}

function toSegments(timeRemaining: number): Segment[] {
  return [
    { value: Math.floor(timeRemaining / DAY_MS), unit: 'd', max: 365 },
    { value: Math.floor((timeRemaining / HOUR_MS) % 24), unit: 'h', max: 24 },
    { value: Math.floor((timeRemaining / MINUTE_MS) % 60), unit: 'm', max: 60 },
    { value: Math.floor((timeRemaining / SECOND_MS) % 60), unit: 's', max: 60 },
  ];
}

function useTimeRemaining(targetDate: Date): number {
  const [timeRemaining, setTimeRemaining] = useState<number>(() => remainingMs(targetDate));

  useEffect(() => {
    const tick = (): void => {
      const diff = remainingMs(targetDate);
      setTimeRemaining(diff);
      if (diff === 0) clearInterval(intervalId);
    };
    const intervalId = setInterval(tick, SECOND_MS);
    // Refresh right away when the target changes, without setting state
    // synchronously inside the effect body.
    const refreshId = setTimeout(tick, 0);

    return () => {
      clearInterval(intervalId);
      clearTimeout(refreshId);
    };
  }, [targetDate]);

  return timeRemaining;
}

export function Countdown({
  targetDate,
  label = 'Countdown to the next bingo!',
}: CountdownProps): React.JSX.Element {
  const timeRemaining = useTimeRemaining(targetDate);

  return (
    <Stack spacing={1} sx={{ alignItems: 'center' }}>
      {label && (
        <Typography variant="h2" sx={{ fontSize: { xs: 20, sm: 26 }, textAlign: 'center' }}>
          {label}
        </Typography>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        {toSegments(timeRemaining).map(({ value, unit, max }) => (
          <CountdownGauge key={unit} value={value} unit={unit} max={max} />
        ))}
      </Box>
    </Stack>
  );
}
