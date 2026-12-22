import { Box, Button, Stack, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { clan } from '../../../config/clan';
import { ClanIdentity } from '../../ClanIdentity/ClanIdentity';
import { gangIcons } from './gangIcons';

interface HomeHeroProps {
  loggedIn: boolean;
  onLogin: () => void;
}

function GangIconRow(): React.JSX.Element {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      useFlexGap
      sx={{ flexWrap: 'wrap', mt: 4, alignItems: 'center' }}
    >
      {gangIcons.map((icon) => (
        <Box
          component="img"
          key={icon.name}
          src={icon.src}
          alt={`${clan.name} ${icon.label} logo`}
          sx={{ width: 20, height: 22, objectFit: 'contain' }}
        />
      ))}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ width: { xs: '100%', sm: 'auto' } }}
      >
        Your people. Your next adventure.
      </Typography>
    </Stack>
  );
}

function HeroCopy({ loggedIn, onLogin }: HomeHeroProps): React.JSX.Element {
  return (
    <Box>
      <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: 2 }}>
        Old School RuneScape · {clan.name} clan
      </Typography>
      <Typography
        variant="h1"
        sx={{
          fontSize: { xs: 44, sm: 54, lg: 64 },
          lineHeight: 1.07,
          letterSpacing: -1,
          mt: 2,
          mb: 3,
        }}
      >
        Good company.
        <br />
        Great drops.
      </Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 440, mb: 3.5 }}>
        A home for the clan, from the first boss trip to the final bingo tile. Team up, find your
        next challenge, and make every drop count.
      </Typography>
      <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
        <Button component={Link} to="/BingoBoard" variant="contained">
          Explore the bingo board →
        </Button>
        {!loggedIn && <Button onClick={onLogin}>Clan member? Log in</Button>}
      </Stack>
      {clan.showGangIcons && <GangIconRow />}
    </Box>
  );
}

export function HomeHero({ loggedIn, onLogin }: HomeHeroProps): React.JSX.Element {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1.05fr 1fr' },
        gap: { xs: 4, md: 7 },
        alignItems: 'center',
        py: { xs: 2, md: 5 },
      }}
    >
      <HeroCopy loggedIn={loggedIn} onLogin={onLogin} />
      <Box>
        <ClanIdentity hero />
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
          Our corner of Gielinor.
        </Typography>
      </Box>
    </Box>
  );
}
