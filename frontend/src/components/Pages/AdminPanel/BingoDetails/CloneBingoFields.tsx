import type { ReactElement } from 'react';
import { Stack, TextField } from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers';
import { requiredDateField } from './requiredDateField';

interface Props {
  name: string;
  startDate: string;
  endDate: string;
  minStartDate: Date;
  minEndDateTime: Date;
  startError?: string;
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
  startError,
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
        views={['year', 'month', 'day', 'hours']}
        showDaysOutsideCurrentMonth
        minDate={minStartDate}
        value={startDate ? new Date(startDate) : null}
        onChange={onStartDateChange}
        slotProps={requiredDateField(startError)}
      />
      <DateTimePicker
        label="End"
        views={['year', 'month', 'day', 'hours']}
        showDaysOutsideCurrentMonth
        minDateTime={minEndDateTime}
        value={endDate ? new Date(endDate) : null}
        onChange={onEndDateChange}
        slotProps={requiredDateField(endError)}
      />
    </Stack>
  );
}
