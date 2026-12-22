import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { adminUrl } from './drafterApi';
import {
  allPlayersAssigned,
  buildDraftItems,
  type BingoPlayer,
  type BingoTeam,
  type DraftItems,
  type SideAccount,
} from './drafterTypes';

interface PlayerRow {
  player: BingoPlayer;
  sideAccounts?: SideAccount[];
}

interface PlayersBody {
  data?: PlayerRow[] | null;
}

type PlayersOutcome =
  | { kind: 'loaded'; players: BingoPlayer[]; sideMap: Record<string, SideAccount[]> }
  | { kind: 'failed'; error: unknown };

async function fetchPlayers(): Promise<PlayersOutcome> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/players'));
    if (!res.ok) throw new Error(`Failed to load players: ${res.statusText}`);
    const json: PlayersBody = await res.json();
    const rows = json.data ?? [];
    const sideMap: Record<string, SideAccount[]> = {};
    for (const row of rows) sideMap[row.player.id] = row.sideAccounts ?? [];
    return { kind: 'loaded', players: rows.map((row) => row.player), sideMap };
  } catch (error) {
    return { kind: 'failed', error };
  }
}

export interface DraftBoardState {
  /** Active tab: 0 = Drafter, 1 = Player Management */
  activeTab: number;
  setActiveTab: (tab: number) => void;
  /** All players registered to the active bingo */
  players: BingoPlayer[];
  loadingPlayers: boolean;
  /** Side accounts keyed by primary player id (from GET /bingo/players). */
  sideAccountsByPlayerId: Record<string, SideAccount[]>;
  setSideAccountsByPlayerId: (
    update: (previous: Record<string, SideAccount[]>) => Record<string, SideAccount[]>,
  ) => void;
  /**
   * DnD items map: 'pool' holds unassigned RSNs; each team id holds its RSNs.
   */
  draftItems: DraftItems;
  setDraftItems: Dispatch<SetStateAction<DraftItems>>;
  /** Last-saved draft layout; used to detect unsaved team changes. */
  savedDraftItems: DraftItems;
  setSavedDraftItems: (items: DraftItems) => void;
  teamsEverSubmitted: boolean;
  setTeamsEverSubmitted: (submitted: boolean) => void;
  /** Loads all players and rebuilds the DnD items map for `teamList`. */
  loadPlayers: (teamList: BingoTeam[]) => Promise<void>;
}

export function useDraftBoard(): DraftBoardState {
  const [activeTab, setActiveTab] = useState(1);
  const defaultTabResolved = useRef(false);
  const [players, setPlayers] = useState<BingoPlayer[]>([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [sideAccountsByPlayerId, setSideAccountsByPlayerId] = useState<
    Record<string, SideAccount[]>
  >({});
  const [draftItems, setDraftItems] = useState<DraftItems>({ pool: [] });
  const [savedDraftItems, setSavedDraftItems] = useState<DraftItems>({ pool: [] });
  const [teamsEverSubmitted, setTeamsEverSubmitted] = useState(false);

  const loadPlayers = useCallback(async (teamList: BingoTeam[]): Promise<void> => {
    setLoadingPlayers(true);
    const outcome = await fetchPlayers();
    if (outcome.kind === 'failed') {
      console.error('Failed to load players', { error: outcome.error });
      setLoadingPlayers(false);
      return;
    }
    const { players: playerList, sideMap } = outcome;
    setPlayers(playerList);
    setSideAccountsByPlayerId(sideMap);
    if (!defaultTabResolved.current) {
      setActiveTab(playerList.length > 0 ? 0 : 1);
      defaultTabResolved.current = true;
    }
    const draft = buildDraftItems(playerList, teamList);
    setDraftItems(draft);
    setSavedDraftItems(draft);
    if (allPlayersAssigned(playerList)) setTeamsEverSubmitted(true);
    setLoadingPlayers(false);
  }, []);

  return {
    activeTab,
    setActiveTab,
    players,
    loadingPlayers,
    sideAccountsByPlayerId,
    setSideAccountsByPlayerId,
    draftItems,
    setDraftItems,
    savedDraftItems,
    setSavedDraftItems,
    teamsEverSubmitted,
    setTeamsEverSubmitted,
    loadPlayers,
  };
}
