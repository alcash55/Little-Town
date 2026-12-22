import { Box, Stack, Typography } from '@mui/material';
import daRules from '../../../assets/Images/daRules.png';

export function RulesHeader(): React.JSX.Element {
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{ justifyContent: 'space-between', alignItems: 'center' }}
    >
      <Box>
        <Typography variant="overline" color="text.secondary">
          Competition handbook
        </Typography>
        <Typography variant="h1" sx={{ my: 1 }}>
          Ready before the first drop.
        </Typography>
        <Typography color="text.secondary">
          The clan rules and setup screenshots, kept together.
        </Typography>
      </Box>
      <Box
        component="img"
        src={daRules}
        alt="Original bingo rules artwork"
        sx={{ width: { xs: 60, sm: 90 }, height: 'auto' }}
      />
    </Stack>
  );
}
