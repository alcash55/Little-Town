import type { ReactElement } from 'react';
import { CircularProgress, FormControl, MenuItem, Select, Typography } from '@mui/material';
import { appColors } from '../../../../layout/Theme/appColors';
import { mutedText, selectSx } from './teamDrafterStyles';
import type { BingoPlayer, BingoTeam } from './drafterTypes';

interface CaptainSelectProps {
  player: BingoPlayer;
  teams: BingoTeam[];
  teamNameById: Record<string, string>;
  captainUpdatingRsn: string | null;
  onSetPlayerCaptain: (rsn: string, captainTeamId: string | null) => void;
  fullWidth?: boolean;
}

function Dash(): ReactElement {
  return (
    <Typography variant="body2" sx={{ color: mutedText }}>
      —
    </Typography>
  );
}

export function CaptainSelect(props: CaptainSelectProps): ReactElement {
  const { player, teams, teamNameById, fullWidth } = props;

  if (props.captainUpdatingRsn === player.rsn) {
    return <CircularProgress size={20} sx={{ color: appColors.accent }} />;
  }

  return (
    <FormControl size="small" disabled={teams.length === 0} fullWidth={fullWidth}>
      <Select
        displayEmpty
        SelectDisplayProps={{ 'aria-label': `Captain for ${player.rsn}` }}
        value={player.captain_team_id ?? ''}
        onChange={(e) => {
          const value = e.target.value;
          props.onSetPlayerCaptain(player.rsn, value === '' ? null : value);
        }}
        sx={{ ...selectSx, ...(fullWidth ? { minWidth: 0, width: '100%' } : {}) }}
        renderValue={(selected) => (selected ? (teamNameById[selected] ?? '—') : <Dash />)}
      >
        <MenuItem value="">
          <Dash />
        </MenuItem>
        {teams.map((team) => (
          <MenuItem key={team.id} value={team.id}>
            {team.name}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
