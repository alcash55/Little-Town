import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { adminUrl } from './drafterApi';
import {
  allPlayersAssigned,
  buildDraftItems,
  mergeUnsavedDraft,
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

const PLAYERS_LOAD_ERROR = 'Could not refresh the roster. The list below may be out of date.';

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
  /** Set when the last roster load failed, so the list on screen may be out of date. */
  playersError: string | null;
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
  /** Puts the board back to the last-saved layout. */
  discardDrags: () => void;
  teamsEverSubmitted: boolean;
  setTeamsEverSubmitted: (submitted: boolean) => void;
  /** Loads all players and rebuilds the DnD items map for `teamList`. */
  loadPlayers: (teamList: BingoTeam[]) => Promise<void>;
}

type SideAccountMap = Record<string, SideAccount[]>;

/**
 * The server layout, plus a ref to it that loadPlayers can read without
 * closing over state (it must stay a stable callback). The ref is written in
 * the setter, never during render.
 */
function useDraftLayout() {
  const [draftItems, setDraftItems] = useState<DraftItems>({ pool: [] });
  const [savedDraftItems, setItems] = useState<DraftItems>({ pool: [] });
  const savedDraftRef = useRef<DraftItems>(savedDraftItems);
  const setSavedDraftItems = useCallback((items: DraftItems) => {
    savedDraftRef.current = items;
    setItems(items);
  }, []);
  // A reload (player added, removed, or made captain) must not throw away drags
  // the admin has not submitted yet. `saved` is read before the ref moves,
  // because the updater below runs after it.
  const applyServerLayout = useCallback(
    (fresh: DraftItems, playerList: BingoPlayer[]) => {
      const saved = savedDraftRef.current;
      setDraftItems((current) => mergeUnsavedDraft({ current, saved, fresh, playerList }));
      setSavedDraftItems(fresh);
    },
    [setSavedDraftItems],
  );
  const discardDrags = useCallback(() => setDraftItems(savedDraftRef.current), []);
  return {
    draftItems,
    setDraftItems,
    savedDraftItems,
    setSavedDraftItems,
    discardDrags,
    applyServerLayout,
  };
}

export function useDraftBoard(): DraftBoardState {
  const [activeTab, setActiveTab] = useState(1);
  const defaultTabResolved = useRef(false);
  const [players, setPlayers] = useState<BingoPlayer[]>([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [playersError, setPlayersError] = useState<string | null>(null);
  const [sideAccountsByPlayerId, setSideAccountsByPlayerId] = useState<SideAccountMap>({});
  const { applyServerLayout, ...layout } = useDraftLayout();
  const [teamsEverSubmitted, setTeamsEverSubmitted] = useState(false);

  const loadPlayers = useCallback(
    async (teamList: BingoTeam[]): Promise<void> => {
      setLoadingPlayers(true);
      const outcome = await fetchPlayers();
      if (outcome.kind === 'failed') {
        console.error('Failed to load players', { error: outcome.error });
        setPlayersError(PLAYERS_LOAD_ERROR);
        setLoadingPlayers(false);
        return;
      }
      const { players: playerList, sideMap } = outcome;
      setPlayersError(null);
      setPlayers(playerList);
      setSideAccountsByPlayerId(sideMap);
      if (!defaultTabResolved.current) {
        setActiveTab(playerList.length > 0 ? 0 : 1);
        defaultTabResolved.current = true;
      }
      const draft = buildDraftItems(playerList, teamList);
      applyServerLayout(draft, playerList);
      if (allPlayersAssigned(playerList)) setTeamsEverSubmitted(true);
      setLoadingPlayers(false);
    },
    [applyServerLayout],
  );

  return {
    activeTab,
    setActiveTab,
    players,
    loadingPlayers,
    playersError,
    sideAccountsByPlayerId,
    setSideAccountsByPlayerId,
    ...layout,
    teamsEverSubmitted,
    setTeamsEverSubmitted,
    loadPlayers,
  };
}
