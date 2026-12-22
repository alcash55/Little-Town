import { Box, Typography } from '@mui/material';
import { HomeFeatureCard } from './HomeFeatureCard';
import { homeFeatures } from './homeFeatures';

interface HomeFeaturesProps {
  loggedIn: boolean;
  onLogin: () => void;
}

export function HomeFeatures({ loggedIn, onLogin }: HomeFeaturesProps): React.JSX.Element {
  return (
    <Box sx={{ py: 3 }}>
      <Typography variant="overline" color="text.secondary">
        A clan competition, together
      </Typography>
      <Typography variant="h2" sx={{ mt: 1, mb: 3 }}>
        More reasons to log in.
      </Typography>
      <Box
        sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 4 }}
      >
        {homeFeatures.map((feature) => (
          <HomeFeatureCard
            key={feature.to}
            feature={feature}
            loggedIn={loggedIn}
            onLogin={onLogin}
          />
        ))}
      </Box>
    </Box>
  );
}
