import type { ReactElement } from 'react';
import { Box, Button, Typography } from '@mui/material';

const formatDate = (value: string): string =>
  value
    ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : 'Not set';

interface Props {
  bingoName: string;
  startDate: string;
  endDate: string;
  boardSize: number;
  numberOfTeams: number;
  teamNames: string[];
  isBingo: boolean;
  onEdit: () => void;
}

export function ReviewStep({
  bingoName,
  startDate,
  endDate,
  boardSize,
  numberOfTeams,
  teamNames,
  isBingo,
  onEdit,
}: Props): ReactElement {
  const rows = [
    ['Bingo name', bingoName],
    ['Start', formatDate(startDate)],
    ['End', formatDate(endDate)],
    ['Board size', boardSize === 16 ? '4 × 4' : '35 tiles'],
    ['Number of teams', String(numberOfTeams)],
    ['Team names', teamNames.slice(0, numberOfTeams).join(', ')],
  ];
  return (
    <Box sx={{ mt: 1 }}>
      <Typography variant="h2">Everything in one view.</Typography>
      <Typography color="text.secondary" variant="body2" sx={{ mt: 1 }}>
        Check all the event details before {isBingo ? 'updating' : 'creating'} the bingo.
      </Typography>
      <Box
        component="dl"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 2,
          my: 3,
        }}
      >
        {rows.map(([label, value]) => (
          <Box key={label} sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}>
            <Typography component="dt" variant="caption" color="text.secondary">
              {label}
            </Typography>
            <Typography component="dd" sx={{ m: 0, mt: 1 }}>
              {value}
            </Typography>
          </Box>
        ))}
      </Box>
      <Button onClick={onEdit} sx={{ px: 0 }}>
        ← Edit event details
      </Button>
    </Box>
  );
}
