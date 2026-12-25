import type { ReactElement } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { applyEdit, type EditingTile, type TilePatch } from './boardTiles';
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
        {editingTile && <EditTileFields editing={editingTile} data={data} onChange={onChange} />}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} color="error">
          Cancel
        </Button>
        <Button
          onClick={onSave}
          color="success"
          variant="outlined"
          disabled={!editingTile || !applyEdit(editingTile)}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
