import type { ReactElement } from 'react';
import type { BingoPlayer, BingoTeam } from '../TeamDrafter/useTeamDrafter';
import { PlayerPicker } from './PlayerPicker';
import type { BoardTile } from './screenshotTypes';
import { SubmissionSelect } from './SubmissionSelect';
import { TilePicker } from './TilePicker';

export interface ReviewFieldsProps {
  submissionId: string;
  tileOptions: (BoardTile & { id: string })[];
  teams: BingoTeam[];
  players: BingoPlayer[];
  boardMissingTileIds: boolean;
  /** True when the board has id-carrying tiles, but none of them are Drops tiles. */
  boardHasNoDropsTiles: boolean;
  tileId: string | undefined;
  teamId: string | undefined;
  playerId: string | undefined;
  busy: boolean;
  onTileChange: (tileId: string) => void;
  onTeamChange: (teamId: string) => void;
  onPlayerChange: (playerId: string) => void;
}

/** The tile, team, and player dropdowns for one pending submission. */
export function ReviewFields(props: ReviewFieldsProps): ReactElement {
  const { submissionId, teamId, busy } = props;
  return (
    <>
      <TilePicker
        submissionId={submissionId}
        tileOptions={props.tileOptions}
        boardMissingTileIds={props.boardMissingTileIds}
        boardHasNoDropsTiles={props.boardHasNoDropsTiles}
        tileId={props.tileId}
        busy={busy}
        onChange={props.onTileChange}
      />
      <SubmissionSelect
        labelId={`team-label-${submissionId}`}
        label="Team"
        value={teamId}
        options={props.teams.map((team) => ({ id: team.id, label: team.name }))}
        disabled={busy || props.teams.length === 0}
        onChange={props.onTeamChange}
      />
      <PlayerPicker
        submissionId={submissionId}
        players={props.players}
        teamId={teamId}
        playerId={props.playerId}
        busy={busy}
        onChange={props.onPlayerChange}
      />
    </>
  );
}
