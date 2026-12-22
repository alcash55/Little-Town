import { useState, type ReactElement } from 'react';
import {
  Alert,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material';
import { appColors } from '../../../../layout/Theme';
import { DeleteBingoActions } from './DeleteBingoActions';

interface Props {
  bingoName: string;
  deleting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (typedName: string) => void;
}

/** Mounted fresh each time the dialog opens, so a stale match never pre-enables Delete. */
export function DeleteBingoForm({
  bingoName,
  deleting,
  error,
  onClose,
  onConfirm,
}: Props): ReactElement {
  const [typed, setTyped] = useState('');
  const matches = typed === bingoName;

  return (
    <>
      <DialogTitle id="delete-bingo-dialog-title">
        <Typography variant="h6" component="span" sx={{ color: 'error.main' }}>
          Delete &quot;{bingoName}&quot;?
        </Typography>
      </DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ color: appColors.textSecondary, mb: 2 }}>
          This permanently deletes the bingo and everything tied to it — teams, tiles, players,
          submissions, and any stored screenshots. <strong>This cannot be undone.</strong>
        </DialogContentText>
        <DialogContentText sx={{ color: appColors.textSecondary, mb: 1.5 }}>
          Type the bingo&apos;s name exactly to confirm:
        </DialogContentText>
        <TextField
          autoFocus
          fullWidth
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={bingoName}
          label="Bingo name"
          slotProps={{ htmlInput: { 'aria-label': 'Type the bingo name to confirm deletion' } }}
        />
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DeleteBingoActions
        deleting={deleting}
        canDelete={matches}
        onClose={onClose}
        onConfirm={() => onConfirm(typed)}
      />
    </>
  );
}
