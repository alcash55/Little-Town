export interface BingoTeam {
  id: string;
  name: string;
  sortOrder: number;
}

export interface BingoPlayer {
  id: string;
  bingo_id: string;
  team_id: string | null;
  captain_team_id: string | null;
  /** Teams the player left since the bingo started. */
  formerTeamIds?: string[];
  rsn: string;
  registered_by: string | null;
  registered_at: string;
}

export interface SideAccount {
  id: string;
  player_id: string;
  rsn: string;
  notes: string | null;
  added_by: string | null;
  added_at: string;
}

/** One row from GET /api/admin/rsn-claims, frozen contract shape. */
export interface RsnClaimAdminRow {
  userId: string;
  username: string;
  rsn: string;
  rsnNormalized: string;
  claimedAt: string;
}

/** One row from GET /api/admin/users, frozen contract shape (Sprint 6, Track A). */
export interface AdminUserOption {
  id: string;
  label: string;
  role: 'user' | 'admin' | 'moderator';
}

/** Items map used by the DnD context: container id -> list of RSN strings */
export type DraftItems = Record<string, string[]>;

/** Per-RSN result after attempting to add a player */
export type AddResult =
  | { status: 'ok' }
  | { status: 'renamed'; originalRsn: string; newRsn: string }
  | { status: 'error'; message: string };

/**
 * Mirrors backend/src/lib/rsn.ts's canonicalizeRsn + normalizeRsn: trim,
 * collapse internal whitespace, treat underscores as spaces, lowercase.
 * There is no route that joins `bingo_players` to `rsn_claims` directly, so
 * the drafter matches the claimed set client-side, kept in lockstep with the
 * server's own normalization so it doesn't silently drift out of sync.
 *
 * This is a duplicate, not a shared import: the frontend build can't pull
 * from backend/src (different runtime, no shared package boundary between
 * the two). If you change this function, change backend/src/lib/rsn.ts's
 * canonicalizeRsn + normalizeRsn to match, or the two silently drift.
 * useTeamDrafter.test.ts imports the backend module directly by relative
 * path and asserts byte-identical output on a shared fixture list, so a
 * drift fails a test instead of failing silently in production.
 */
export function normalizeRsnForMatch(rsn: string): string {
  return rsn.replace(/_/g, ' ').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function draftsEqual(a: DraftItems, b: DraftItems): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    const left = a[key] ?? [];
    const right = b[key] ?? [];
    if (left.length !== right.length) return false;
    if (left.some((rsn, i) => rsn !== right[i])) return false;
  }
  return true;
}

export function allPlayersAssigned(playerList: BingoPlayer[]): boolean {
  return playerList.length > 0 && playerList.every((p) => p.team_id != null);
}

/** Build the initial DnD items map from a player list + team list. */
export function buildDraftItems(playerList: BingoPlayer[], teamList: BingoTeam[]): DraftItems {
  const pool: string[] = [];
  const map: DraftItems = {};
  for (const t of teamList) map[t.id] = [];

  for (const p of playerList) {
    const draftTeamId = p.captain_team_id ?? p.team_id;
    const bucket = draftTeamId ? map[draftTeamId] : undefined;
    if (!bucket) pool.push(p.rsn);
    else if (p.captain_team_id) bucket.unshift(p.rsn);
    else bucket.push(p.rsn);
  }
  return { pool, ...map };
}

export function containerHolding(layout: DraftItems, rsn: string): string | undefined {
  return Object.keys(layout).find((container) => layout[container]?.includes(rsn));
}

interface Layouts {
  current: DraftItems;
  saved: DraftItems;
  fresh: DraftItems;
  captains: Set<string>;
}

/**
 * Where a player belongs after a reload. A captain sits where the server put
 * them. Anyone else keeps the container the user dragged them to, but only if
 * that container still exists and differs from the last saved layout. A
 * player the user did not move follows the server, so another admin's move
 * is not reverted.
 */
function placement(rsn: string, layouts: Layouts): string | undefined {
  const { current, saved, fresh, captains } = layouts;
  const serverContainer = containerHolding(fresh, rsn);
  if (captains.has(rsn)) return serverContainer;
  const dragged = containerHolding(current, rsn);
  const moved = dragged !== undefined && dragged !== containerHolding(saved, rsn);
  return moved && dragged in fresh ? dragged : serverContainer;
}

/**
 * Layout after a roster reload: a three-way merge of what the user sees
 * (`current`), the last saved layout (`saved`) and the server's new layout
 * (`fresh`). With no unsaved drags the server layout wins. Otherwise only the
 * players the user moved keep their container. Order inside a container
 * keeps the user's order, then the server's order for everyone else, with
 * captains first as the server has them. Removed players drop out and new
 * ones arrive where the server put them.
 */
export function mergeUnsavedDraft(input: {
  current: DraftItems;
  saved: DraftItems;
  fresh: DraftItems;
  playerList: BingoPlayer[];
}): DraftItems {
  const { current, saved, fresh, playerList } = input;
  if (draftsEqual(current, saved)) return fresh;
  const captains = new Set(playerList.filter((p) => p.captain_team_id).map((p) => p.rsn));
  const layouts: Layouts = { current, saved, fresh, captains };
  const target = new Map<string, string>();
  for (const { rsn } of playerList) {
    const container = placement(rsn, layouts);
    if (container) target.set(rsn, container);
  }
  const merged: DraftItems = {};
  for (const [container, serverOrder] of Object.entries(fresh)) {
    const members = (list: string[]): string[] =>
      list.filter((rsn) => target.get(rsn) === container);
    const front = members(serverOrder).filter((rsn) => captains.has(rsn));
    const ordered = [...front, ...members(current[container] ?? []), ...members(serverOrder)];
    merged[container] = [...new Set(ordered)];
  }
  return merged;
}
