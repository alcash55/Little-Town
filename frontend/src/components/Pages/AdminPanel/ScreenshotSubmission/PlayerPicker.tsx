import type { ReactElement } from 'react';
import { Typography } from '@mui/material';
import { textSecondary } from '../TeamDrafter/teamDrafterStyles';
import type { BingoPlayer } from '../TeamDrafter/useTeamDrafter';
import { SubmissionSelect } from './SubmissionSelect';

interface PlayerPickerProps {
  submissionId: string;
  players: BingoPlayer[];
  teamId: string | undefined;
  playerId: string | undefined;
  busy: boolean;
  onChange: (playerId: string) => void;
}

interface PlayerHintProps {
  teamId: string | undefined;
  playerCount: number;
  playerId: string | undefined;
}

function PlayerHint({ teamId, playerCount, playerId }: PlayerHintProps): ReactElement | null {
  if (!teamId) {
    return (
      <Typography variant="caption" sx={{ color: textSecondary }}>
        Choose a team, then the player who submitted this drop.
      </Typography>
    );
  }
  if (playerCount === 0) {
    return (
      <Typography variant="caption" sx={{ color: textSecondary }}>
        No players registered on this team yet.
      </Typography>
    );
  }
  // Attribution is required to approve, so this is more than a nudge.
  if (!playerId) {
    return (
      <Typography variant="caption" sx={{ color: 'warning.main' }}>
        Pick the player who submitted this drop — required to approve.
      </Typography>
    );
  }
  return null;
}

/** The player dropdown, limited to the chosen team, with its guidance hint. */
export function PlayerPicker({
  submissionId,
  players,
  teamId,
  playerId,
  busy,
  onChange,
}: PlayerPickerProps): ReactElement {
  const teamPlayers = teamId ? players.filter((p) => p.team_id === teamId) : [];
  return (
    <>
      <SubmissionSelect
        labelId={`player-label-${submissionId}`}
        label="Player"
        value={playerId}
        options={teamPlayers.map((player) => ({ id: player.id, label: player.rsn }))}
        disabled={busy || !teamId || teamPlayers.length === 0}
        required
        onChange={onChange}
      />
      <PlayerHint teamId={teamId} playerCount={teamPlayers.length} playerId={playerId} />
    </>
  );
}
