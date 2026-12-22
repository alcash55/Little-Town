import type { BingoPlayer, BingoTeam, SideAccount } from './drafterTypes';

export type TrackedPlayersListProps = {
  players: BingoPlayer[];
  teams: BingoTeam[];
  teamNameById: Record<string, string>;
  sideAccountsByPlayerId: Record<string, SideAccount[]>;
  removingRsn: string | null;
  captainUpdatingRsn: string | null;
  /**
   * Player ids with no rsn_claims row pointing at them, flagged here for
   * quick visibility while managing the roster. The full "chase list" lives
   * on the RSN Claims tab.
   */
  unclaimedPlayerIds: Set<string>;
  onRemovePlayer: (rsn: string) => void;
  onOpenSideAccountDialog: (player: BingoPlayer) => void;
  onSetPlayerCaptain: (rsn: string, captainTeamId: string | null) => void;
};

/** Props for one roster row (table row or mobile card). */
export type PlayerRowProps = Omit<
  TrackedPlayersListProps,
  'players' | 'sideAccountsByPlayerId' | 'unclaimedPlayerIds'
> & {
  player: BingoPlayer;
  sideAccounts: SideAccount[];
  isUnclaimed: boolean;
};

/** Builds the per-row props for `player` from the list props. */
export function rowPropsFor(list: TrackedPlayersListProps, player: BingoPlayer): PlayerRowProps {
  return {
    player,
    sideAccounts: list.sideAccountsByPlayerId[player.id] ?? [],
    isUnclaimed: list.unclaimedPlayerIds.has(player.id),
    teams: list.teams,
    teamNameById: list.teamNameById,
    removingRsn: list.removingRsn,
    captainUpdatingRsn: list.captainUpdatingRsn,
    onRemovePlayer: list.onRemovePlayer,
    onOpenSideAccountDialog: list.onOpenSideAccountDialog,
    onSetPlayerCaptain: list.onSetPlayerCaptain,
  };
}
