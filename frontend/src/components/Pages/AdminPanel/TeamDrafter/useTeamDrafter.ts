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
import { useRosterLoad, type ReloadRoster, type RosterLoadState } from './useRosterLoad';
import { useRosterActions, type RosterActionsState } from './useRosterActions';
import { useRsnClaimsAdmin, type RsnClaimsAdminState } from './useRsnClaimsAdmin';
import { useSideAccounts, type SideAccountsState } from './useSideAccounts';
import type { BingoTeam } from './drafterTypes';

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

export type TeamDrafterState = RosterLoadState &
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
function useBoardSubmit(input: {
  board: DraftBoard;
  teams: BingoTeam[];
  reloadPlayers: ReloadRoster;
}): DraftSubmitState {
  const { board, teams, reloadPlayers } = input;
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
    teams,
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
  const { applyPlayers, players, draftItems, savedDraftItems, teamsEverSubmitted } = board;
  const bingo = useBingoTeams();
  const { teams, applyTeams } = bingo;
  const roster = useRosterLoad({ applyTeams, applyPlayers });
  const { reloadPlayers } = roster;

  const submit = useBoardSubmit({ board, teams, reloadPlayers });

  const claims = useRsnClaimsAdmin();
  const derived = useDraftDerived({
    teams,
    players,
    draftItems,
    savedDraftItems,
    submitting: submit.submitting,
    rosterIsStale: roster.loadingPlayers || roster.playersError !== null,
    teamsEverSubmitted,
  });
  const unclaimed = useUnclaimedPlayers({
    players,
    rsnClaims: claims.rsnClaims,
    loadingRsnClaims: claims.loadingRsnClaims,
  });

  return {
    ...roster,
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
