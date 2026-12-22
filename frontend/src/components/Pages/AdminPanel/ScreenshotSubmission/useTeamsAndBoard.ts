import { useCallback, useState } from 'react';
import type { BingoTeam } from '../TeamDrafter/useTeamDrafter';
import { requestTeamsAndBoard } from './screenshotApi';
import type { BoardTile, ReviewBingoContext } from './screenshotTypes';

export interface TeamsAndBoard {
  board: BoardTile[];
  teams: BingoTeam[];
  /** Resolved via /bingo/latest, so it survives the bingo ending. */
  bingo: ReviewBingoContext | null;
  /** Non-fatal: the pickers stay at their last-known values. */
  teamsBoardError: string | null;
  dismissTeamsBoardError: () => void;
  fetchTeamsAndBoard: () => Promise<void>;
}

/** The bingo context, team picker rows, and board tiles. */
export function useTeamsAndBoard(): TeamsAndBoard {
  const [board, setBoard] = useState<BoardTile[]>([]);
  const [teams, setTeams] = useState<BingoTeam[]>([]);
  const [bingo, setBingo] = useState<ReviewBingoContext | null>(null);
  const [teamsBoardError, setTeamsBoardError] = useState<string | null>(null);

  const fetchTeamsAndBoard = useCallback(async () => {
    const outcome = await requestTeamsAndBoard();
    if (outcome.latest) {
      const { bingo: latest, teams: sorted } = outcome.latest;
      setBingo(
        latest
          ? { id: latest.id, name: latest.name, status: latest.status, endDate: latest.endDate }
          : null,
      );
      setTeams(sorted);
    }
    if (outcome.board) setBoard(outcome.board);
    setTeamsBoardError(outcome.error);
  }, []);

  const dismissTeamsBoardError = useCallback(() => setTeamsBoardError(null), []);

  return { board, teams, bingo, teamsBoardError, dismissTeamsBoardError, fetchTeamsAndBoard };
}
