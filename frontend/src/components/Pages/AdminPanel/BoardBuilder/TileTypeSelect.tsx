import type { ReactElement } from 'react';
import { FormControl, InputLabel, MenuItem, Select, type SelectChangeEvent } from '@mui/material';
import type { TileTypeOption } from './boardTiles';

interface Props {
  options: TileTypeOption[];
  value: number;
  onSelect: (option: TileTypeOption) => void;
}

export function TileTypeSelect({ options, value, onSelect }: Props): ReactElement {
  const handleChange = (e: SelectChangeEvent<number>): void => {
    const selected = options.find((o) => o.value === e.target.value);
    if (selected) onSelect(selected);
  };

  return (
    <FormControl variant="outlined" sx={{ m: 1, minWidth: 120, width: '100%' }} required>
      <InputLabel id="tile-type-select-label">Tile Type</InputLabel>
      <Select
        labelId="tile-type-select-label"
        id="tile-type-select"
        value={value}
        onChange={handleChange}
        label="Tile Type"
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.name}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
