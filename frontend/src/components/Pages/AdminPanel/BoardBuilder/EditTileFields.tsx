import type { ReactElement } from 'react';
import { Stack } from '@mui/material';
import {
  MIN_AMOUNT,
  MIN_POINTS,
  type EditingTile,
  type TilePatch,
  type TileTypeName,
} from './boardTiles';
import { TASK_FIELDS } from './taskFieldConfig';
import { TileNumberField } from './TileNumberField';
import { TileTaskAutocomplete } from './TileTaskAutocomplete';
import type { AutocompleteData } from './useAutocompleteData';

interface Props {
  editing: EditingTile;
  data: AutocompleteData;
  onChange: (fields: TilePatch) => void;
}

const AMOUNT_LABELS: Record<TileTypeName, string> = {
  'Kill Count': 'Kill Count',
  Experience: 'Experience',
  Drops: 'Drops Amount',
};

export function EditTileFields({ editing, data, onChange }: Props): ReactElement {
  const { tile, points, amount } = editing;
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
      <TileNumberField
        id="edit-tile-points"
        label="Points"
        min={MIN_POINTS}
        value={points}
        onChange={(value) => onChange({ points: value })}
      />
      <TileNumberField
        id="edit-tile-amount"
        label={AMOUNT_LABELS[tile.type]}
        min={MIN_AMOUNT}
        value={amount}
        onChange={(value) => onChange({ amount: value })}
      />
    </Stack>
  );
}
