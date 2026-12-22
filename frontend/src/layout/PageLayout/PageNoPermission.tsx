import { Box, Typography } from '@mui/material';
import LockOutlined from '@mui/icons-material/LockOutlined';

export function PageNoPermission(): React.JSX.Element {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: 2,
        color: 'text.secondary',
        pt: 4,
      }}
    >
      <LockOutlined fontSize="inherit" sx={{ fontSize: 64 }} />
      <Typography variant="body1" sx={{ textAlign: 'left' }}>
        You don&apos;t have permission to view this page.
      </Typography>
    </Box>
  );
}
