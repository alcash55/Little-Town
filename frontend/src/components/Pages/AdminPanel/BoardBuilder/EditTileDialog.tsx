import type { ReactElement } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { isValidPoints, type EditingTile, type TilePatch } from './boardTiles';
import { EditTileFields } from './EditTileFields';
import type { AutocompleteData } from './useAutocompleteData';

interface Props {
  editingTile: EditingTile | null;
  data: AutocompleteData;
  onChange: (fields: TilePatch) => void;
  onCancel: () => void;
  onSave: () => void;
}

export function EditTileDialog({
  editingTile,
  data,
  onChange,
  onCancel,
  onSave,
}: Props): ReactElement {
  return (
    <Dialog open={!!editingTile} onClose={onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Edit Tile</DialogTitle>
      <DialogContent>
        {editingTile && (
          <EditTileFields
            tile={editingTile.tile}
            points={editingTile.points}
            data={data}
            onChange={onChange}
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} color="error">
          Cancel
        </Button>
        <Button
          onClick={onSave}
          color="success"
          variant="outlined"
          disabled={!isValidPoints(editingTile?.points)}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
