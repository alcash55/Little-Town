import type { ReactElement } from 'react';
import { Stack, TextField } from '@mui/material';
import { TASK_FIELDS } from './taskFieldConfig';
import { TileFormActions } from './TileFormActions';
import { TileTaskAutocomplete } from './TileTaskAutocomplete';
import { TileTypeSelect } from './TileTypeSelect';
import { TileValueField } from './TileValueField';
import type { BoardBuilderState } from './useBoardBuilder';

export function TileFormPanel({ b }: { b: BoardBuilderState }): ReactElement {
  const taskField = TASK_FIELDS[b.tileType.name];

  return (
    <Stack
      spacing={3}
      sx={{ justifyContent: 'center', alignItems: 'center', maxWidth: 500, width: '100%' }}
    >
      <TileTypeSelect
        options={b.tilesTypeOptions}
        value={b.tileType.value}
        onSelect={(option) => {
          b.setTileType(option);
          b.setTileTask('');
        }}
      />

      <TileTaskAutocomplete
        id={`tile-task-${taskField.idSuffix}`}
        label={taskField.label}
        value={b.tileTask}
        onChange={b.setTileTask}
        options={b[taskField.source]}
        loading={b.loading}
      />

      <TextField
        id="tile-points"
        label="Tile Points"
        variant="outlined"
        type="number"
        fullWidth
        required
        value={b.tilePoints ?? ''}
        onChange={(e) => b.setTilePoints(Number(e.target.value))}
      />

      <TileValueField {...b} />

      <TileFormActions b={b} />
    </Stack>
  );
}
