import {
  getAllSideAccounts,
  savePlayerSnapshot,
  clearStartSnapshot,
  type BingoPlayer,
} from "../db/players.js";
import { mapWithConcurrency, HISCORE_CONCURRENCY } from "../lib/concurrency.js";
import { hiscores } from "./hiscores.js";
import {
  checkSideAccountRsnChange,
  RsnChangeSource,
} from "./rsnChangeDetection.js";
import type { SideAccount } from "../types/index.js";

// -------------------------------------------------------
// Side-account hiscore snapshot polling (Sprint 5 follow-up).
//
// Since Sprint 3, upsert_player_hiscore_start/current accept a
// p_side_account_id, and bingo_player_hiscores has a side_account_id
// column, but nothing ever called savePlayerSnapshot with one — the cron
// and activation flows only ever iterated primary accounts. That starved
// GET /api/bingo/:bingoId/conflicts (db/conflicts.ts): its
// bingo_player_hiscore_history rows are populated by a DB trigger on every
// write to bingo_player_hiscores (20260711000000_hiscore_conflict_history
// .sql), so simply writing side-account snapshot rows here is enough —
// history and conflict detection follow automatically with no further
// application code.
//
// Sprint 6: side accounts now go through the same RSN-change detection +
// Wise Old Man auto-rename flow as primary accounts
// (services/rsnChangeDetection.ts's checkSideAccountRsnChange), backed by
// rsn_change_log's nullable side_account_id column
// (20260712000000_rsn_change_log_wom.sql).
// -------------------------------------------------------

export interface SideSnapshotResult {
  playerId: string;
  sideAccountId: string;
  rsn: string;
  ok: boolean;
  error?: string;
  /** True when the hiscores have no such name. */
  notFound?: boolean;
}

/**
 * Fetches hiscores for one side account and writes whichever snapshot
 * type(s) are requested. Never throws — a failed side-account lookup must
 * never fail the parent player's own main-account snapshot (callers run
 * this as a separate best-effort phase), so every outcome is reported via
 * the returned `ok`/`error` instead of a rejection.
 *
 * Runs RSN-change detection (checkSideAccountRsnChange) on a 404: logs an
 * unresolved rsn_change_log row keyed by side_account_id, attempts a Wise
 * Old Man auto-rename same as primary accounts, and if confirmed, updates
 * bingo_player_side_accounts.rsn and proceeds with the already-fetched
 * hiscore data for the new name so this tick's snapshot isn't lost.
 */
async function snapshotOneSideAccount(
  playerId: string,
  sideAccount: SideAccount,
  types: Array<"start" | "current">,
  source: RsnChangeSource,
  retakeExisting = false,
  notBefore?: Date
): Promise<SideSnapshotResult> {
  const base = {
    playerId,
    sideAccountId: sideAccount.id,
    rsn: sideAccount.rsn,
  };
  try {
    const data = await hiscores(sideAccount.rsn, { notBefore });
    const rsnCheck = await checkSideAccountRsnChange(
      sideAccount,
      Boolean(data),
      source
    );
    const effectiveData = data ?? rsnCheck.hiscoreData ?? null;
    if (!effectiveData) {
      console.warn(
        `[sideAccountSnapshots] Side account "${sideAccount.rsn}" (of player ${playerId}) is not ranked ` +
          "on the OSRS hiscores and no confirmed Wise Old Man rename resolved it — skipping its snapshot."
      );
      return {
        ...base,
        ok: false,
        notFound: true,
        error: `Side account "${sideAccount.rsn}" is not ranked on the OSRS hiscores`,
      };
    }
    if (notBefore && effectiveData.updatedAt < notBefore) {
      return {
        ...base,
        ok: false,
        error: `The hiscores for side account "${sideAccount.rsn}" are out of date`,
      };
    }
    // retakeExisting (TEAM-BRIEF.md Sprint 14, D2 fix; only ever true from an
    // activation call whose `types` includes "start") — clears any
    // pre-existing start row for this side account first so it gets a fresh
    // baseline instead of savePlayerSnapshot's default insert-if-absent no-op.
    if (retakeExisting && types.includes("start")) {
      await clearStartSnapshot(playerId, sideAccount.id);
    }
    for (const type of types) {
      await savePlayerSnapshot(playerId, type, effectiveData, sideAccount.id);
    }
    const effectiveRsn = rsnCheck.renamed ? rsnCheck.newRsn! : sideAccount.rsn;
    return { ...base, rsn: effectiveRsn, ok: true };
  } catch (e) {
    console.error(
      `[sideAccountSnapshots] Failed to snapshot side account "${sideAccount.rsn}":`,
      e
    );
    return {
      ...base,
      ok: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

export interface SideAccountSnapshotTask {
  playerId: string;
  sideAccount: SideAccount;
}

/**
 * Snapshots an explicit list of (player, side account) pairs, for the given
 * snapshot type(s). Shared worker behind both `snapshotAllSideAccounts`
 * (derives the pair list from a player list) and the targeted
 * "just these specific side accounts" callers (TEAM-BRIEF.md Sprint 7,
 * Track A item 2 — POST .../side-accounts' immediate snapshot and
 * retake-start-snapshots' extended missing-snapshot sweep, both in
 * routes/admin.ts) that snapshot side accounts without re-deriving from
 * their parent's full roster.
 *
 * OSRS lookups run through mapWithConcurrency at the same HISCORE_CONCURRENCY
 * budget every other hiscore fan-out in this app uses (not a second,
 * uncoordinated pool).
 *
 * Never throws: per-side-account failures are reported in the returned
 * array, never as a rejection. With `notBefore`, hiscores fetched earlier than
 * that count as a failure.
 */
export async function snapshotSideAccountTasks(
  tasks: SideAccountSnapshotTask[],
  types: Array<"start" | "current">,
  source: RsnChangeSource,
  retakeExisting = false,
  notBefore?: Date
): Promise<SideSnapshotResult[]> {
  if (!tasks.length) return [];

  const settled = await mapWithConcurrency(
    tasks,
    HISCORE_CONCURRENCY,
    ({ playerId, sideAccount }) =>
      snapshotOneSideAccount(
        playerId,
        sideAccount,
        types,
        source,
        retakeExisting,
        notBefore
      )
  );

  // snapshotOneSideAccount never throws, so every entry is fulfilled — this
  // fallback only exists to satisfy the PromiseSettledResult type.
  return settled.map((r) =>
    r.status === "fulfilled"
      ? r.value
      : {
          playerId: "",
          sideAccountId: "",
          rsn: "",
          ok: false,
          error: "Unexpected rejection",
        }
  );
}

/**
 * Snapshots every side account belonging to each of `players`, for the
 * given snapshot type(s) ("current" only for the cron's periodic refresh;
 * "start" + "current" for activation/retake, mirroring how main-account
 * snapshots are taken).
 *
 * Fetches side accounts for the whole bingo in one `getAllSideAccounts(
 * bingoId)` call (#55) rather than one `getSideAccounts` query per player —
 * `players` is filtered down to afterward in memory, so a caller passing a
 * subset of the bingo's roster (e.g. retake-start-snapshots' "just the
 * still-missing ones") still only snapshots that subset's side accounts,
 * same as before. `playerSnapshotCron.ts` runs this every 20 minutes for
 * every player in the active bingo, so this is the one call site where the
 * per-row query pattern actually cost something at scale.
 *
 * Because every caller here runs this as a separate phase strictly after its
 * own main-account pass (never concurrently with it), the peak number of
 * in-flight OSRS requests at any instant never exceeds HISCORE_CONCURRENCY,
 * regardless of how many side accounts exist.
 *
 * Never throws: per-side-account failures are reported in the returned
 * array, never as a rejection.
 */
export async function snapshotAllSideAccounts(
  bingoId: string,
  players: Pick<BingoPlayer, "id">[],
  types: Array<"start" | "current">,
  source: RsnChangeSource,
  retakeExisting = false,
  notBefore?: Date
): Promise<SideSnapshotResult[]> {
  if (!players.length) return [];

  const sideAccountsByPlayer = await getAllSideAccounts(bingoId);
  const playerIds = new Set(players.map((p) => p.id));

  const tasks = Object.entries(sideAccountsByPlayer).flatMap(
    ([playerId, sideAccounts]) =>
      playerIds.has(playerId)
        ? sideAccounts.map((sideAccount) => ({ playerId, sideAccount }))
        : []
  );

  return snapshotSideAccountTasks(
    tasks,
    types,
    source,
    retakeExisting,
    notBefore
  );
}
