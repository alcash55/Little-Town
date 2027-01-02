import type { BingoPlayer } from '../TeamDrafter/useTeamDrafter';

/**
 * The players a team's drop can belong to. Includes players who left the team
 * during the bingo, because a drop from before the move still counts for it.
 */
export function teamPlayerOptions(
  players: BingoPlayer[],
  teamId: string | null | undefined,
): Array<{ id: string; label: string }> {
  if (!teamId) return [];
  return players.flatMap(({ id, rsn, team_id, formerTeamIds }) => {
    if (team_id === teamId) return [{ id, label: rsn }];
    return formerTeamIds?.includes(teamId) ? [{ id, label: `${rsn} (left the team)` }] : [];
  });
}
