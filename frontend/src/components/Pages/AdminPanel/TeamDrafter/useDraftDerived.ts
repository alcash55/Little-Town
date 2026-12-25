import { useMemo } from 'react';
import {
  draftsEqual,
  normalizeRsnForMatch,
  type BingoPlayer,
  type BingoTeam,
  type DraftItems,
  type RsnClaimAdminRow,
} from './drafterTypes';

interface DraftDerivedInput {
  teams: BingoTeam[];
  players: BingoPlayer[];
  draftItems: DraftItems;
  savedDraftItems: DraftItems;
  submitting: boolean;
  /** The roster is loading or failed to load, so a submit could undo changes not shown yet. */
  rosterIsStale: boolean;
  teamsEverSubmitted: boolean;
}

export interface DraftDerivedState {
  teamNameById: Record<string, string>;
  /** Players the server keeps on the team they captain. */
  captainRsns: Set<string>;
  /** True when at least one team container has a player in it. */
  anyTeamHasPlayers: boolean;
  /** True when the pool is empty (all players have been drafted). */
  poolIsEmpty: boolean;
  draftIsDirty: boolean;
  submitTeamsDisabled: boolean;
  submitTeamsLabel: string;
}

export function useDraftDerived(input: DraftDerivedInput): DraftDerivedState {
  const { teams, players, draftItems, savedDraftItems, teamsEverSubmitted } = input;
  const submitBlocked = input.submitting || input.rosterIsStale;
  const teamNameById = useMemo(() => Object.fromEntries(teams.map((t) => [t.id, t.name])), [teams]);
  const captainRsns = useMemo(
    () => new Set(players.filter((p) => p.captain_team_id).map((p) => p.rsn)),
    [players],
  );
  const anyTeamHasPlayers = teams.some((t) => (draftItems[t.id]?.length ?? 0) > 0);
  const poolIsEmpty = (draftItems['pool']?.length ?? 0) === 0 && players.length > 0;
  const draftIsDirty = !draftsEqual(draftItems, savedDraftItems);
  return {
    teamNameById,
    captainRsns,
    anyTeamHasPlayers,
    poolIsEmpty,
    draftIsDirty,
    submitTeamsDisabled: submitBlocked || !poolIsEmpty || (teamsEverSubmitted && !draftIsDirty),
    submitTeamsLabel: teamsEverSubmitted && draftIsDirty ? 'Update Teams' : 'Submit Teams',
  };
}

interface UnclaimedInput {
  players: BingoPlayer[];
  rsnClaims: RsnClaimAdminRow[];
  loadingRsnClaims: boolean;
}

export interface UnclaimedState {
  unclaimedPlayers: BingoPlayer[];
  unclaimedPlayerIds: Set<string>;
  /** Same set keyed by raw RSN, since the Drafter tab's DnD pool tracks RSNs. */
  unclaimedRsnSet: Set<string>;
}

/**
 * Players with no rsn_claims row pointing at them: an admin typed them in
 * and no real account has confirmed ownership. Empty while claims load, so
 * the drafter never flashes every player as unclaimed.
 */
export function useUnclaimedPlayers(input: UnclaimedInput): UnclaimedState {
  const { players, rsnClaims, loadingRsnClaims } = input;
  const claimedRsnNormalizedSet = useMemo(
    () => new Set(rsnClaims.map((c) => c.rsnNormalized)),
    [rsnClaims],
  );
  const unclaimedPlayers = useMemo(
    () =>
      loadingRsnClaims
        ? []
        : players.filter((p) => !claimedRsnNormalizedSet.has(normalizeRsnForMatch(p.rsn))),
    [loadingRsnClaims, players, claimedRsnNormalizedSet],
  );
  const unclaimedPlayerIds = useMemo(
    () => new Set(unclaimedPlayers.map((p) => p.id)),
    [unclaimedPlayers],
  );
  const unclaimedRsnSet = useMemo(
    () => new Set(unclaimedPlayers.map((p) => p.rsn)),
    [unclaimedPlayers],
  );
  return { unclaimedPlayers, unclaimedPlayerIds, unclaimedRsnSet };
}
