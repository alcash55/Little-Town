import { Box, useTheme } from '@mui/material';

export function SkipToContentLink(): React.JSX.Element {
  const theme = useTheme();
  return (
    <Box
      component="a"
      href="#main-content"
      sx={{
        position: 'absolute',
        left: -10000,
        zIndex: theme.zIndex.modal + 1,
        '&:focus': { left: 8, top: 8, p: 1, bgcolor: 'background.paper' },
      }}
    >
      Skip to content
    </Box>
  );
}
