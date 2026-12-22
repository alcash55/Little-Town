import { Box, Button, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import type { HomeFeature } from './homeFeatures';

interface HomeFeatureCardProps {
  feature: HomeFeature;
  loggedIn: boolean;
  onLogin: () => void;
}

export function HomeFeatureCard({
  feature,
  loggedIn,
  onLogin,
}: HomeFeatureCardProps): React.JSX.Element {
  const isPublic = loggedIn || feature.to === '/Resources';
  return (
    <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}>
      <Typography variant="caption" color="primary">
        {feature.number}
      </Typography>
      <Typography variant="h3" sx={{ mt: 1.5, mb: 1 }}>
        {feature.title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2, minHeight: { md: 70 } }}>
        {feature.text}
      </Typography>
      <Button
        component={isPublic ? Link : 'button'}
        to={isPublic ? feature.to : undefined}
        onClick={isPublic ? undefined : onLogin}
        sx={{ px: 0 }}
      >
        {feature.label} →
      </Button>
    </Box>
  );
}
