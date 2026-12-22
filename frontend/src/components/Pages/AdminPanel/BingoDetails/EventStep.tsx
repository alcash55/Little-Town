import type { ReactElement } from 'react';
import { Box, Stack, TextField, Typography } from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers';
import { clan } from '../../../../config/clan';

interface Props {
  bingoName: string;
  startDate: string;
  endDate: string;
  minStartDate: Date;
  minEndDate: Date;
  onNameChange: (name: string) => void;
  onStartDateChange: (date: Date | null) => void;
  onEndDateChange: (date: Date | null) => void;
}

export function EventStep({
  bingoName,
  startDate,
  endDate,
  minStartDate,
  minEndDate,
  onNameChange,
  onStartDateChange,
  onEndDateChange,
}: Props): ReactElement {
  return (
    <Stack spacing={3} sx={{ mt: 1 }}>
      <Box>
        <Typography variant="h2">Name it. Set the dates.</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Choose when the competition begins and ends. Times use your local time zone.
        </Typography>
      </Box>
      <TextField
        id="bingo-name"
        label="Bingo name"
        placeholder={`${new Date().getFullYear()} ${clan.name} Bingo`}
        value={bingoName}
        onChange={(e) => onNameChange(e.target.value)}
        fullWidth
        required
      />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <DateTimePicker
          label="Start"
          showDaysOutsideCurrentMonth
          minDate={minStartDate}
          value={startDate ? new Date(startDate) : null}
          onChange={onStartDateChange}
          slotProps={{ textField: { required: true, fullWidth: true } }}
          sx={{ flex: 1, minWidth: 0 }}
        />
        <DateTimePicker
          label="End"
          showDaysOutsideCurrentMonth
          minDate={minEndDate}
          value={endDate ? new Date(endDate) : null}
          onChange={onEndDateChange}
          slotProps={{ textField: { required: true, fullWidth: true } }}
          sx={{ flex: 1, minWidth: 0 }}
        />
      </Stack>
    </Stack>
  );
}
