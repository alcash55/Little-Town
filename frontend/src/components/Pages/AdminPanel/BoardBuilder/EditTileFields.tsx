import type { ReactElement } from 'react';
import { Stack, TextField } from '@mui/material';
import type { Tile, TilePatch } from './boardTiles';
import { TASK_FIELDS } from './taskFieldConfig';
import { TileTaskAutocomplete } from './TileTaskAutocomplete';
import type { AutocompleteData } from './useAutocompleteData';

interface Props {
  tile: Tile;
  data: AutocompleteData;
  onChange: (fields: TilePatch) => void;
}

function TypeSpecificField({ tile, onChange }: Pick<Props, 'tile' | 'onChange'>): ReactElement {
  switch (tile.type) {
    case 'Kill Count':
      return (
        <TextField
          label="Kill Count"
          type="number"
          fullWidth
          value={tile.killCount}
          onChange={(e) => onChange({ killCount: Number(e.target.value) })}
        />
      );
    case 'Experience':
      return (
        <TextField
          label="Experience"
          type="number"
          fullWidth
          value={tile.experience}
          onChange={(e) => onChange({ experience: Number(e.target.value) })}
        />
      );
    case 'Drops':
      return (
        <TextField
          label="Drops Amount"
          type="number"
          fullWidth
          value={tile.dropsAmount}
          onChange={(e) => onChange({ dropsAmount: Number(e.target.value) })}
        />
      );
  }
}

export function EditTileFields({ tile, data, onChange }: Props): ReactElement {
  const field = TASK_FIELDS[tile.type];
  return (
    <Stack spacing={2} sx={{ pt: 1 }}>
      <TileTaskAutocomplete
        id="edit-tile-task"
        label={field.label}
        value={tile.task}
        onChange={(value) => onChange({ task: value })}
        options={data[field.source]}
        loading={data.loading}
      />
      <TextField
        label="Points"
        type="number"
        fullWidth
        value={tile.points}
        onChange={(e) => onChange({ points: Number(e.target.value) })}
      />
      <TypeSpecificField tile={tile} onChange={onChange} />
    </Stack>
  );
}
