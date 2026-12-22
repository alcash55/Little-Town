import type { ReactElement } from 'react';
import { Box, Button, CircularProgress, TextField } from '@mui/material';
import { inputSx, outlinedButtonSx } from './teamDrafterStyles';

export interface SideAccountFormProps {
  newSideRsn: string;
  setNewSideRsn: (v: string) => void;
  newSideNotes: string;
  setNewSideNotes: (v: string) => void;
  addingSideAccount: boolean;
  onAdd: () => void;
}

export function SideAccountForm(props: SideAccountFormProps): ReactElement {
  const { newSideRsn, newSideNotes, addingSideAccount, onAdd } = props;
  return (
    <Box sx={{ display: 'flex', gap: 1.5, mb: 2, alignItems: 'flex-start' }}>
      <TextField
        label="RSN"
        size="small"
        value={newSideRsn}
        onChange={(e) => props.setNewSideRsn(e.target.value)}
        sx={{ flex: 1, ...inputSx }}
        onKeyDown={(e) => e.key === 'Enter' && onAdd()}
      />
      <TextField
        label="Notes (optional)"
        size="small"
        value={newSideNotes}
        onChange={(e) => props.setNewSideNotes(e.target.value)}
        sx={{ flex: 1.5, ...inputSx }}
      />
      <Button
        variant="outlined"
        color="success"
        disabled={addingSideAccount || !newSideRsn.trim()}
        onClick={onAdd}
        sx={{ mt: 0.25, whiteSpace: 'nowrap', ...outlinedButtonSx }}
      >
        {addingSideAccount ? <CircularProgress size={18} /> : 'Add'}
      </Button>
    </Box>
  );
}
