import type { ReactElement } from 'react';
import { FormControl, InputLabel, MenuItem, Select } from '@mui/material';
import { selectSx, textSecondary } from '../TeamDrafter/teamDrafterStyles';

export interface SelectOption {
  id: string;
  label: string;
}

interface SubmissionSelectProps {
  labelId: string;
  label: string;
  value: string | undefined;
  options: SelectOption[];
  disabled: boolean;
  required?: boolean;
  onChange: (value: string) => void;
}

/** A small labeled dropdown in the review cards' visual style. */
export function SubmissionSelect({
  labelId,
  label,
  value,
  options,
  disabled,
  required,
  onChange,
}: SubmissionSelectProps): ReactElement {
  return (
    <FormControl size="small" fullWidth required={required} disabled={disabled}>
      <InputLabel id={labelId} sx={{ color: textSecondary }}>
        {label}
      </InputLabel>
      <Select
        labelId={labelId}
        label={label}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        sx={{ ...selectSx, width: '100%' }}
      >
        {options.map((option) => (
          <MenuItem key={option.id} value={option.id}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
