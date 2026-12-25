import type { ReactElement } from 'react';
import { Stack, TextField } from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers';

interface Props {
  name: string;
  startDate: string;
  endDate: string;
  minStartDate: Date;
  minEndDateTime: Date;
  endError?: string;
  onNameChange: (name: string) => void;
  onStartDateChange: (date: Date | null) => void;
  onEndDateChange: (date: Date | null) => void;
}

export function CloneBingoFields({
  name,
  startDate,
  endDate,
  minStartDate,
  minEndDateTime,
  endError,
  onNameChange,
  onStartDateChange,
  onEndDateChange,
}: Props): ReactElement {
  return (
    <Stack spacing={2}>
      <TextField
        autoFocus
        fullWidth
        label="New bingo name"
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
        required
      />
      <DateTimePicker
        label="Start"
        views={['day', 'month', 'hours']}
        showDaysOutsideCurrentMonth
        minDate={minStartDate}
        value={startDate ? new Date(startDate) : null}
        onChange={onStartDateChange}
        slotProps={{ textField: { required: true, error: false, fullWidth: true } }}
      />
      <DateTimePicker
        label="End"
        views={['day', 'month', 'hours']}
        showDaysOutsideCurrentMonth
        minDateTime={minEndDateTime}
        value={endDate ? new Date(endDate) : null}
        onChange={onEndDateChange}
        slotProps={{
          textField: {
            required: true,
            error: Boolean(endError),
            helperText: endError,
            fullWidth: true,
          },
        }}
      />
    </Stack>
  );
}
