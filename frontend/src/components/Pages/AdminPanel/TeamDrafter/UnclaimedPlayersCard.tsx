import type { ReactElement } from 'react';
import { Box, Card, CardContent, Chip, CircularProgress, Typography } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { appColors } from '../../../../layout/Theme/appColors';
import { cardSx, textPrimary, textSecondary } from './teamDrafterStyles';
import type { BingoPlayer } from './drafterTypes';

interface UnclaimedPlayersCardProps {
  loading: boolean;
  players: BingoPlayer[];
}

function UnclaimedBody({ loading, players }: UnclaimedPlayersCardProps): ReactElement {
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
        <CircularProgress size={28} sx={{ color: appColors.accent }} />
      </Box>
    );
  }
  if (players.length === 0) {
    return (
      <Typography variant="body1" sx={{ color: textSecondary }}>
        Every tracked player has a confirmed claim.
      </Typography>
    );
  }
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
      {players.map((p) => (
        <Chip
          key={p.id}
          size="small"
          icon={<WarningAmberIcon fontSize="small" />}
          label={p.rsn}
          color="warning"
          variant="outlined"
        />
      ))}
    </Box>
  );
}

export function UnclaimedPlayersCard(props: UnclaimedPlayersCardProps): ReactElement {
  return (
    <Card sx={cardSx}>
      <CardContent>
        <Typography variant="h2" sx={{ fontSize: 20, mb: 0.5, color: textPrimary }}>
          Unclaimed Players
        </Typography>
        <Typography variant="body1" sx={{ color: textSecondary, mb: 2, fontSize: 14 }}>
          Tracked for this bingo but no real account has confirmed the RSN — an admin typed these in
          directly, so these players never see their own team data until they claim it from
          onboarding.
        </Typography>
        <UnclaimedBody {...props} />
      </CardContent>
    </Card>
  );
}
