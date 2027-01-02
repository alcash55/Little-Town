import type { ReactElement } from 'react';
import { Box, Button, Typography } from '@mui/material';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import { appColors } from '../../../../layout/Theme';

export function DangerZone({ onDelete }: { onDelete: () => void }): ReactElement {
  return (
    <Box
      sx={{
        width: '100%',
        border: '1px solid',
        borderColor: 'error.main',
        borderRadius: 1,
        p: 2,
      }}
    >
      <Typography variant="body2" sx={{ color: 'error.light', fontWeight: 700, mb: 1 }}>
        Danger zone
      </Typography>
      <Typography variant="body2" sx={{ color: appColors.textSecondary, mb: 1.5 }}>
        Permanently deletes this bingo and everything tied to it — teams, tiles, players,
        submissions, and stored screenshots. This cannot be undone.
      </Typography>
      <Button
        variant="contained"
        color="error"
        startIcon={<DeleteForeverIcon />}
        onClick={onDelete}
      >
        Delete Bingo
      </Button>
    </Box>
  );
}
