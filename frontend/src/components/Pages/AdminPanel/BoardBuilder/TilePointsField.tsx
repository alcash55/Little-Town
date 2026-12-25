import type { ReactElement } from 'react';
import { TextField } from '@mui/material';
import { isValidPoints, type PointsInput } from './boardTiles';

interface Props {
  id: string;
  label: string;
  value: PointsInput;
  onChange: (points: PointsInput) => void;
}

/** Number('') is 0, so a cleared field has to be kept apart from a typed 0. */
const parsePoints = (text: string): PointsInput => (text.trim() === '' ? null : Number(text));

export function TilePointsField({ id, label, value, onChange }: Props): ReactElement {
  // Undefined means nobody has typed yet, which is too early for an error.
  const invalid = value !== undefined && !isValidPoints(value);
  return (
    <TextField
      id={id}
      label={label}
      type="number"
      fullWidth
      required
      value={value ?? ''}
      onChange={(e) => onChange(parsePoints(e.target.value))}
      error={invalid}
      helperText={invalid ? 'Enter a whole number of 0 or more.' : undefined}
      slotProps={{ htmlInput: { min: 0, step: 1 } }}
    />
  );
}
