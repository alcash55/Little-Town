import { useCallback, useState } from 'react';
import type { Tile } from '../BoardBuilder/useBoardBuilder';
import type { PendingScreenshotSubmission } from '../ScreenshotSubmission/screenshotTypes';
import type { BingoPlayer } from '../TeamDrafter/useTeamDrafter';
import type { PlayerStat, TeamStat, UnresolvableTile } from './bingoOverviewTypes';
import {
  requestPendingScreenshots,
  requestPlayerStats,
  requestPlayersAndBoard,
  requestTeamStats,
} from './overviewListApi';
import type { OverviewRecorder } from './bingoOverviewTypes';

export interface RosterData {
  players: BingoPlayer[];
  board: Tile[];
  playerStats: PlayerStat[];
  playerStatsError: string | null;
  teamStats: TeamStat[];
  unresolvableTiles: UnresolvableTile[];
  pendingScreenshots: PendingScreenshotSubmission[];
  fetchPlayersAndBoard: () => Promise<void>;
  fetchPlayerStats: () => Promise<void>;
  fetchTeamStats: () => Promise<void>;
  fetchPendingScreenshots: () => Promise<void>;
}

export function useRosterData(record: OverviewRecorder): RosterData {
  const [players, setPlayers] = useState<BingoPlayer[]>([]);
  const [board, setBoard] = useState<Tile[]>([]);
  const [playerStats, setPlayerStats] = useState<PlayerStat[]>([]);
  const [playerStatsError, setPlayerStatsError] = useState<string | null>(null);
  const [teamStats, setTeamStats] = useState<TeamStat[]>([]);
  const [unresolvableTiles, setUnresolvableTiles] = useState<UnresolvableTile[]>([]);
  const [pendingScreenshots, setPendingScreenshots] = useState<PendingScreenshotSubmission[]>([]);

  const fetchPlayersAndBoard = useCallback(async () => {
    const result = await requestPlayersAndBoard();
    if (result.players) setPlayers(result.players);
    if (result.board) setBoard(result.board);
  }, []);

  const fetchPlayerStats = useCallback(async () => {
    const result = await requestPlayerStats();
    setPlayerStats(result.stats);
    setPlayerStatsError(result.error);
    if (result.fingerprint !== null) record('playerStats', result.fingerprint);
  }, [record]);

  const fetchTeamStats = useCallback(async () => {
    const result = await requestTeamStats();
    setTeamStats(result.teamStats);
    setUnresolvableTiles(result.unresolvable);
    if (result.fingerprint !== null) record('teamStats', result.fingerprint);
  }, [record]);

  const fetchPendingScreenshots = useCallback(async () => {
    const items = await requestPendingScreenshots();
    if (!items) return;
    setPendingScreenshots(items);
    record('pendingScreenshots', JSON.stringify(items));
  }, [record]);

  return {
    players,
    board,
    playerStats,
    playerStatsError,
    teamStats,
    unresolvableTiles,
    pendingScreenshots,
    fetchPlayersAndBoard,
    fetchPlayerStats,
    fetchTeamStats,
    fetchPendingScreenshots,
  };
}
