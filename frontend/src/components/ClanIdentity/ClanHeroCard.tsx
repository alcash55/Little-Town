import { Box, Stack, Typography } from '@mui/material';
import { appColors } from '../../layout/Theme';
import bandos from '../../assets/Images/bosses/bandos-chestplate.png';
import ancestral from '../../assets/Images/bosses/ancestral-hat.png';
import cerberus from '../../assets/Images/bosses/cerberus.webp';

interface ClanHeroCardProps {
  name: React.ReactNode;
}

export function ClanHeroCard({ name }: ClanHeroCardProps): React.JSX.Element {
  return (
    <Box
      sx={{ p: { xs: 3, md: 5 }, border: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
    >
      <Typography variant="overline" color="text.secondary">
        Old School RuneScape · Clan bingo
      </Typography>
      {name}
      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
        Team up. Chase the next tile. Bring the proof.
      </Typography>
      <Stack direction="row" spacing={3} sx={{ mt: 3 }}>
        {[bandos, ancestral, cerberus].map((src) => (
          <Box
            key={src}
            component="img"
            src={src}
            alt="OSRS task artwork"
            sx={{
              width: 44,
              height: 52,
              objectFit: 'contain',
              imageRendering: 'pixelated',
              filter: `drop-shadow(0 3px 3px ${appColors.background})`,
            }}
          />
        ))}
      </Stack>
    </Box>
  );
}
