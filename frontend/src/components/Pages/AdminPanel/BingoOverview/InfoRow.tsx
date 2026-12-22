import { Box, Stack, Typography } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';
import { appColors } from '../../../../layout/Theme';

interface InfoRowProps {
  icon: ReactNode;
  label: string;
  value: string;
}

export function InfoRow({ icon, label, value }: InfoRowProps): ReactElement {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
      <Box sx={{ color: appColors.accent, display: 'flex' }}>{icon}</Box>
      <Typography variant="body2" sx={{ minWidth: 110 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 500 }}>
        {value}
      </Typography>
    </Stack>
  );
}
