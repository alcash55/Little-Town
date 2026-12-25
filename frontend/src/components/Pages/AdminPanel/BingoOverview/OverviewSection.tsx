import { Box, Card, CardContent, CardHeader, Typography } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';
import { appColors } from '../../../../layout/Theme';

interface OverviewSectionProps {
  icon: ReactNode;
  title: string;
  subheader?: ReactNode;
  children: ReactNode;
}

export function OverviewSection({
  icon,
  title,
  subheader,
  children,
}: OverviewSectionProps): ReactElement {
  return (
    <Card sx={{ width: '100%' }}>
      <CardHeader
        avatar={<Box sx={{ color: appColors.accent, display: 'flex' }}>{icon}</Box>}
        title={
          <Typography variant="h3" component="h2" sx={{ fontSize: 18 }}>
            {title}
          </Typography>
        }
        subheader={subheader}
      />
      <CardContent sx={{ pt: 0 }}>{children}</CardContent>
    </Card>
  );
}
