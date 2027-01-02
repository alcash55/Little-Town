import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { SvgIconComponent } from '@mui/icons-material';
import { PlayerRow, TileInfo } from './useTeamData';

export function fmtDate(iso: string | null | undefined): string {
  return iso
    ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : '—';
}

/** The line under a player's name: when their scores were saved, or that they left. */
export function syncLabel(player: PlayerRow, prefix = ''): string {
  if (player.formerMember) return 'Left the team';
  return player.snapshotTakenAt
    ? `${prefix}${fmtDate(player.snapshotTakenAt)}`
    : 'No snapshot yet';
}

/**
 * Mirrors backend/src/services/completionEngine.ts's `normalizeTaskText`
 * exactly (trim -> lowercase -> collapse internal whitespace) — copied, not
 * imported, so backend code never ships in the frontend bundle. D1 fix
 * (TEAM-BRIEF.md Sprint 14): `skillDeltas`/`activityDeltas` from
 * GET /my-team-data are now keyed by this same normalized form (see that
 * route's handler), while `tile.task` (bingo_board_tiles.task) is stored
 * lowercase but NOT whitespace-collapsed — normalizing both sides here is
 * what makes the lookup below match regardless of which side happens to
 * already be "clean". A future rename of either side's convention breaks
 * this pairing loudly (see this file's test suite's keying-contract test).
 */
export function normalizeTaskText(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function fmtProgress(val: number, type: TileInfo['type']): string {
  if (type === 'Experience') {
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}m xp`;
    if (val >= 1_000) return `${(val / 1_000).toFixed(1)}k xp`;
    return `${val} xp`;
  }
  return `${val} kc`;
}

/** One shared vocabulary for every status cell, table or mobile. */
export type CellState = 'complete' | 'approved' | 'inProgress' | 'pending' | 'none';

export type TileCellData = {
  state: CellState;
  /** Short text shown next to the icon in the cell itself — never icon-only. */
  label: string;
  /** Fuller text for the tooltip / accessible description. */
  detail: string;
};

/**
 * Status is a fixed, reserved vocabulary — always icon + visible label so
 * state never rides on color alone (matches DependencyHealthSection's
 * STATUS_META convention on the BingoOverview page). Colors are MUI theme
 * status tokens (palette.success/info/warning/text), not new hex.
 */
export const CELL_STATE_META: Record<
  CellState,
  { icon: SvgIconComponent; color: string; srLabel: string }
> = {
  complete: { icon: CheckCircleIcon, color: 'success.main', srLabel: 'Complete' },
  approved: { icon: CheckCircleIcon, color: 'success.main', srLabel: 'Approved' },
  inProgress: { icon: TrendingUpIcon, color: 'info.main', srLabel: 'In progress' },
  pending: { icon: HourglassEmptyIcon, color: 'warning.main', srLabel: 'Pending review' },
  none: { icon: RadioButtonUncheckedIcon, color: 'text.secondary', srLabel: 'Not started' },
};

function getDropCell(tile: TileInfo, player: PlayerRow): TileCellData {
  // GET /my-team-data's dropStatus is keyed by the tile's real-cased task
  // (fixed at the source in backend/src/routes/bingo.ts).
  const status = player.dropStatus[tile.task];
  if (status === 'approved') {
    return { state: 'approved', label: 'Approved', detail: `${tile.task}: drop approved` };
  }
  if (status === 'pending') {
    return {
      state: 'pending',
      label: 'Pending',
      detail: `${tile.task}: screenshot submitted, awaiting review`,
    };
  }
  return { state: 'none', label: '—', detail: `${tile.task}: no submission yet` };
}

function getProgressCell(tile: TileInfo, val: number): TileCellData {
  const progressText = fmtProgress(val, tile.type);
  if (tile.target && val >= tile.target) {
    return {
      state: 'complete',
      label: progressText,
      detail: `${tile.task}: ${progressText} — target met`,
    };
  }
  // Floor, not round: the target-met case returned above, so 100% here would be a lie.
  const pct = tile.target ? Math.min(100, Math.floor((val / tile.target) * 100)) : null;
  return {
    state: 'inProgress',
    label: pct !== null ? `${progressText} · ${pct}%` : progressText,
    detail: `${tile.task}: ${progressText}${
      pct !== null ? ` — ${pct}% of target` : ' logged so far'
    }`,
  };
}

/** Resolve a single player × tile intersection into a renderable cell. */
export function getTileCell(tile: TileInfo, player: PlayerRow): TileCellData {
  if (tile.type === 'Drops') return getDropCell(tile, player);

  // Look up by the normalized task text, matching how GET /my-team-data keys
  // skillDeltas/activityDeltas (backend/src/routes/bingo.ts): tile.task is
  // stored lowercase ("hitpoints") while the hiscore API's canonical name is
  // real-cased ("Hitpoints"), so a raw lookup misses on casing for every
  // KC/XP tile.
  const normalizedTask = normalizeTaskText(tile.task);
  const deltas = tile.type === 'Experience' ? player.skillDeltas : player.activityDeltas;
  const val = deltas[normalizedTask] ?? 0;

  if (!val) {
    return { state: 'none', label: '—', detail: `${tile.task}: no progress yet` };
  }
  return getProgressCell(tile, val);
}

export function tileTypeColor(type: TileInfo['type']): '#64b4ff' | '#ffa050' | '#b39ddb' {
  return type === 'Experience' ? '#64b4ff' : type === 'Kill Count' ? '#ffa050' : '#b39ddb';
}

export function tileTarget(tile: TileInfo): string | null {
  if (tile.type === 'Drops' || !tile.target) return null;
  return tile.type === 'Experience' ? fmtProgress(tile.target, tile.type) : `${tile.target} kc`;
}
