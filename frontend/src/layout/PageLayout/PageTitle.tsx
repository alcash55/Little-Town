import { Typography } from '@mui/material';

export function PageTitle({ title }: { title?: string }): React.JSX.Element | null {
  if (!title) return null;
  return (
    <Typography variant="h1" sx={{ fontSize: { xs: 30, sm: 38 }, mb: 1, textAlign: 'left' }}>
      {title}
    </Typography>
  );
}
