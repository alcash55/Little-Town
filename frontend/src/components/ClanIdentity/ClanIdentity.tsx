import { lazy, Suspense } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { clan } from '../../config/clan';
import { ClanHeroCard } from './ClanHeroCard';
const LittleTownLogo = lazy(() =>
  import('./LittleTownLogo').then((m) => ({ default: m.LittleTownLogo })),
);
export function ClanIdentity({ hero = false }: { hero?: boolean }): React.JSX.Element {
  const name = (
    <Typography
      component="span"
      variant={hero ? 'h2' : 'h6'}
      sx={{
        display: 'block',
        overflowWrap: 'anywhere',
        fontSize: hero ? { xs: 32, md: 42 } : { xs: 16, sm: 20 },
      }}
    >
      {clan.name}
    </Typography>
  );
  if (clan.loadingAnimation === 'little-town') {
    return (
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Suspense fallback={name}>
          <LittleTownLogo hero={hero} />
        </Suspense>
        {!hero && <Box sx={{ display: { xs: 'none', sm: 'block' } }}>{name}</Box>}
      </Stack>
    );
  }
  if (!hero) return name;
  return <ClanHeroCard name={name} />;
}
