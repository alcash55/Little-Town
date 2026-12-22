import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import type { BingoPlayer, BingoTeam } from '../TeamDrafter/useTeamDrafter';
import { TeamRosterCard } from './TeamRosterCard';

interface TeamRosterProps {
  teams: BingoTeam[];
  players: BingoPlayer[];
}

export function TeamRoster({ teams, players }: TeamRosterProps): ReactElement {
  if (teams.length === 0) return <Typography variant="body2">No teams assigned yet.</Typography>;
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, width: '100%' }}>
      {teams.map((team) => (
        <TeamRosterCard
          key={team.id}
          team={team}
          members={players.filter((p) => p.team_id === team.id || p.captain_team_id === team.id)}
        />
      ))}
    </Box>
  );
}
