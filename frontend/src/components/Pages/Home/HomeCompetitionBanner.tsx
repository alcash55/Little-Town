import { Box, Button, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

export function HomeCompetitionBanner(): React.JSX.Element {
  return (
    <Box
      sx={{
        borderLeft: 3,
        borderColor: 'primary.main',
        bgcolor: 'background.paper',
        p: { xs: 3, md: 4 },
        my: 3,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 3,
        flexWrap: 'wrap',
      }}
    >
      <Box>
        <Typography variant="overline" color="text.secondary">
          The clan competition
        </Typography>
        <Typography variant="h2" sx={{ my: 1 }}>
          Pick your next hunt.
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Explore the tasks as a guest, or log in to follow your team's progress.
        </Typography>
      </Box>
      <Button component={Link} to="/BingoBoard" variant="outlined">
        View competition →
      </Button>
    </Box>
  );
}
