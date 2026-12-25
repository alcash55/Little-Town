import { useCallback } from 'react';
import { useAddPlayers, type AddPlayersState } from './useAddPlayers';
import { useBingoTeams, type BingoTeamsState } from './useBingoTeams';
import { useDraftBoard, type DraftBoardState } from './useDraftBoard';
import {
  useDraftDerived,
  useUnclaimedPlayers,
  type DraftDerivedState,
  type UnclaimedState,
} from './useDraftDerived';
import { useDraftSubmit, type DraftSubmitState } from './useDraftSubmit';
import { useRosterActions, type RosterActionsState } from './useRosterActions';
import { useRsnClaimsAdmin, type RsnClaimsAdminState } from './useRsnClaimsAdmin';
import { useSideAccounts, type SideAccountsState } from './useSideAccounts';

export { normalizeRsnForMatch } from './drafterTypes';
export type {
  AddResult,
  AdminUserOption,
  BingoPlayer,
  BingoTeam,
  DraftItems,
  RsnClaimAdminRow,
  SideAccount,
} from './drafterTypes';

interface ReloadState {
  /** Refetches teams and players; the retry for a failed roster load. */
  reloadPlayers: () => Promise<void>;
}

export type TeamDrafterState = ReloadState &
  BingoTeamsState &
  DraftBoardState &
  DraftDerivedState &
  UnclaimedState &
  DraftSubmitState &
  AddPlayersState &
  RosterActionsState &
  SideAccountsState &
  RsnClaimsAdminState;

type DraftBoard = ReturnType<typeof useDraftBoard>;

/** Connects the submit and reset requests to the board's saved-layout state. */
function useBoardSubmit(board: DraftBoard, reloadPlayers: () => Promise<void>): DraftSubmitState {
  const { draftItems, savedDraftItems, discardDrags, setSavedDraftItems, setTeamsEverSubmitted } =
    board;
  const onSubmitted = useCallback(
    (items: typeof draftItems) => {
      setSavedDraftItems(items);
      setTeamsEverSubmitted(true);
    },
    [setSavedDraftItems, setTeamsEverSubmitted],
  );
  const onReset = useCallback(() => setTeamsEverSubmitted(false), [setTeamsEverSubmitted]);
  return useDraftSubmit({
    draftItems,
    savedDraftItems,
    reloadPlayers,
    onSubmitted,
    discardDrags,
    onReset,
  });
}

export function useTeamDrafter(): TeamDrafterState {
  const board = useDraftBoard();
  const { loadPlayers, players, draftItems, savedDraftItems, teamsEverSubmitted } = board;
  const bingo = useBingoTeams(loadPlayers);
  const { teams, reloadTeams } = bingo;
  // Teams reload with the roster: a team another admin deleted would otherwise
  // stay on the board, with its players, until the page is reloaded.
  const reloadPlayers = useCallback(
    async () => loadPlayers(await reloadTeams()),
    [loadPlayers, reloadTeams],
  );

  const submit = useBoardSubmit(board, reloadPlayers);

  const claims = useRsnClaimsAdmin();
  const derived = useDraftDerived({
    teams,
    players,
    draftItems,
    savedDraftItems,
    submitting: submit.submitting,
    teamsEverSubmitted,
  });
  const unclaimed = useUnclaimedPlayers({
    players,
    rsnClaims: claims.rsnClaims,
    loadingRsnClaims: claims.loadingRsnClaims,
  });

  return {
    reloadPlayers,
    ...bingo,
    ...board,
    ...derived,
    ...unclaimed,
    ...submit,
    ...useAddPlayers(reloadPlayers),
    ...useRosterActions(reloadPlayers),
    ...useSideAccounts({ updateByPlayer: board.setSideAccountsByPlayerId }),
    ...claims,
  };
}
