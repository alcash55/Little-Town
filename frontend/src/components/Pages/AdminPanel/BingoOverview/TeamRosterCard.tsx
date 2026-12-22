import { Card, CardContent, CardHeader, Stack, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import type { BingoPlayer, BingoTeam } from '../TeamDrafter/useTeamDrafter';
import { RosterMember } from './RosterMember';

interface TeamRosterCardProps {
  team: BingoTeam;
  members: BingoPlayer[];
}

export function TeamRosterCard({ team, members }: TeamRosterCardProps): ReactElement {
  return (
    <Card sx={{ flex: '1 1 180px', minWidth: 180 }}>
      <CardHeader
        title={
          <Typography variant="body1" sx={{ fontWeight: 600, fontSize: 14 }}>
            {team.name}
          </Typography>
        }
        sx={{ pb: 0 }}
      />
      <CardContent sx={{ pt: 1, pb: '8px !important' }}>
        {members.length === 0 ? (
          <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
            No players
          </Typography>
        ) : (
          <Stack spacing={0.5}>
            {members.map((p) => (
              <RosterMember key={p.rsn} rsn={p.rsn} isCaptain={p.captain_team_id === team.id} />
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
