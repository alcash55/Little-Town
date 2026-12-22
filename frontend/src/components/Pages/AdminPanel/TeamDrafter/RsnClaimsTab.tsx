import type { ReactElement } from 'react';
import { Box } from '@mui/material';
import { RsnClaimsCard } from './RsnClaimsCard';
import { RsnClaimsDialogsHost } from './RsnClaimsDialogsHost';
import { UnclaimedPlayersCard } from './UnclaimedPlayersCard';
import type { TeamDrafterState } from './useTeamDrafter';

/**
 * RSN claims administration:
 *   1. Release/reassign a claimed RSN against the
 *      GET|DELETE|PATCH /api/admin/rsn-claims contract.
 *   2. Flag pool players nobody has actually claimed, so an admin knows who
 *      to chase. No route joins bingo_players to rsn_claims, so this is a
 *      client-side match (see normalizeRsnForMatch).
 */
export function RsnClaimsTab(props: TeamDrafterState): ReactElement {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, width: '100%' }}>
      <UnclaimedPlayersCard
        loading={props.loadingPlayers || props.loadingRsnClaims}
        players={props.unclaimedPlayers}
      />
      <RsnClaimsCard {...props} />
      <RsnClaimsDialogsHost {...props} />
    </Box>
  );
}
