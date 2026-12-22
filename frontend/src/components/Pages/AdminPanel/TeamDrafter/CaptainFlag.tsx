import type { ReactElement } from 'react';
import { Chip, Typography } from '@mui/material';
import { mutedText } from './teamDrafterStyles';

export function CaptainFlag({ isCaptain }: { isCaptain: boolean }): ReactElement {
  if (isCaptain) return <Chip label="Yes" size="small" color="success" variant="outlined" />;
  return (
    <Typography variant="body2" sx={{ color: mutedText, fontSize: 13 }}>
      No
    </Typography>
  );
}
