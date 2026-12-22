import type { SideAccount } from './drafterTypes';

export type SideAccountsByPlayer = Record<string, SideAccount[]>;

interface MapEdit {
  map: SideAccountsByPlayer;
  playerId: string;
}

export function withSideAccount(edit: MapEdit & { account: SideAccount }): SideAccountsByPlayer {
  return { ...edit.map, [edit.playerId]: [...(edit.map[edit.playerId] ?? []), edit.account] };
}

export function withoutSideAccount(
  edit: MapEdit & { sideAccountId: string },
): SideAccountsByPlayer {
  const kept = (edit.map[edit.playerId] ?? []).filter((s) => s.id !== edit.sideAccountId);
  return { ...edit.map, [edit.playerId]: kept };
}
