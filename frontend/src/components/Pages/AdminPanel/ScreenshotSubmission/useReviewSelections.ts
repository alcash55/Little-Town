import { useCallback, useState } from 'react';
import { omitKey } from './omitKey';

type Selection = Record<string, string>;

export interface ReviewSelections {
  tileSelection: Selection;
  teamSelection: Selection;
  playerSelection: Selection;
  setTileForSubmission: (submissionId: string, tileId: string) => void;
  setTeamForSubmission: (submissionId: string, teamId: string) => void;
  setPlayerForSubmission: (submissionId: string, playerId: string) => void;
  clearSelections: (submissionId: string) => void;
}

/** Per-submission tile, team, and player picks, keyed by submission id. */
export function useReviewSelections(): ReviewSelections {
  const [tileSelection, setTileSelection] = useState<Selection>({});
  const [teamSelection, setTeamSelection] = useState<Selection>({});
  const [playerSelection, setPlayerSelection] = useState<Selection>({});

  const setTileForSubmission = useCallback((submissionId: string, tileId: string) => {
    setTileSelection((prev) => ({ ...prev, [submissionId]: tileId }));
  }, []);

  const setTeamForSubmission = useCallback((submissionId: string, teamId: string) => {
    setTeamSelection((prev) => ({ ...prev, [submissionId]: teamId }));
    // The player picker's options depend on the team, so a player chosen
    // under a different team is no longer valid.
    setPlayerSelection((prev) => omitKey(prev, submissionId));
  }, []);

  const setPlayerForSubmission = useCallback((submissionId: string, playerId: string) => {
    setPlayerSelection((prev) => ({ ...prev, [submissionId]: playerId }));
  }, []);

  const clearSelections = useCallback((submissionId: string) => {
    setTileSelection((prev) => omitKey(prev, submissionId));
    setTeamSelection((prev) => omitKey(prev, submissionId));
    setPlayerSelection((prev) => omitKey(prev, submissionId));
  }, []);

  return {
    tileSelection,
    teamSelection,
    playerSelection,
    setTileForSubmission,
    setTeamForSubmission,
    setPlayerForSubmission,
    clearSelections,
  };
}
