import { activateBingo, recordStartWait } from "../db/bingos.js";
import {
  getBingoPlayers,
  getPlayersMissingStartSnapshot,
  getSideAccountsMissingStartSnapshot,
  savePlayerSnapshot,
  clearStartSnapshot,
  BingoPlayer,
} from "../db/players.js";
import { mapWithConcurrency, HISCORE_CONCURRENCY } from "../lib/concurrency.js";
import { hiscores } from "./hiscores.js";
import { checkRsnChange, RsnChangeSource } from "./rsnChangeDetection.js";
import {
  snapshotAllSideAccounts,
  snapshotSideAccountTasks,
  SideSnapshotResult,
} from "./sideAccountSnapshots.js";
import type { WaitingAccount } from "../types/index.js";

// Re-exported for existing call sites (routes/admin.ts, playerSnapshotCron.ts)
// that import HISCORE_CONCURRENCY from here — the value itself now lives in
// lib/concurrency.ts so services/sideAccountSnapshots.ts can share it
// without a circular import back to this module.
export { HISCORE_CONCURRENCY };

export interface PlayerSnapshotResult {
  rsn: string;
  playerId: string;
  ok: boolean;
  error?: string;
  /** True when the hiscores have no such name. */
  notFound?: boolean;
}

class NotOnHiscoresError extends Error {}

/**
 * Takes start + current snapshots for an explicit list of players, capped at
 * HISCORE_CONCURRENCY in-flight hiscore lookups, and — as a separate capped
 * phase afterward — start + current snapshots for every one of those
 * players' side accounts too (see services/sideAccountSnapshots.ts; this is
 * what feeds GET /api/bingo/:bingoId/conflicts). Also runs RSN-change
 * detection (TEAM-BRIEF.md Track A item 1) on every MAIN-account lookup
 * made (side accounts aren't covered — see sideAccountSnapshots.ts).
 *
 * `savePlayerSnapshot(..., "start", ...)` only ever writes once per account
 * (see db/players.ts), so calling this again for the same players — e.g. the
 * retake-start-snapshots admin route retrying just the ones still missing a
 * start snapshot — is idempotent by default: accounts that already
 * succeeded are simply re-confirmed ("start" untouched, "current"
 * refreshed).
 *
 * `retakeExisting` (TEAM-BRIEF.md Sprint 14, D2 fix; default false) flips
 * that: when true, any EXISTING start snapshot is cleared first
 * (db/players.ts's clearStartSnapshot) so this call's fresh hiscore fetch
 * becomes the new baseline instead of being ignored. Set by bingo
 * activation ONLY (both manual and cron auto-activation, via
 * takeActivationSnapshots below) — activation time IS the baseline for the
 * bingo about to start, so a start snapshot taken earlier at registration
 * (which can predate activation by days) must be replaced, not preserved.
 * retake-start-snapshots (routes/admin.ts) must keep the default
 * (false) — it exists to fill in snapshots that failed during activation,
 * not to move an already-correct baseline.
 *
 * A failed side-account lookup never fails the parent player's own
 * main-account outcome — `failed`/`succeeded` only ever reflect main
 * accounts; side-account results are reported separately in `sideResults`.
 *
 * Only hiscores fetched during this call count. A cached score from earlier
 * would credit play from before the event.
 */
export async function snapshotStartAndCurrent(
  bingoId: string,
  players: BingoPlayer[],
  source: RsnChangeSource,
  retakeExisting = false
): Promise<{
  succeeded: number;
  failed: string[];
  results: PlayerSnapshotResult[];
  sideResults: SideSnapshotResult[];
}> {
  if (!players.length)
    return { succeeded: 0, failed: [], results: [], sideResults: [] };

  const notBefore = new Date();
  const settled = await mapWithConcurrency(
    players,
    HISCORE_CONCURRENCY,
    async (player) => {
      const data = await hiscores(player.rsn, { notBefore });
      // RSN-change detection + Sprint 6's WOM auto-rename (see
      // services/rsnChangeDetection.ts) — a confirmed rename updates
      // bingo_players.rsn and hands back hiscore data for the new name so
      // this activation/retake attempt can proceed under it immediately.
      const rsnCheck = await checkRsnChange(player, Boolean(data), source);
      const effectiveData = data ?? rsnCheck.hiscoreData ?? null;
      if (!effectiveData) {
        throw new NotOnHiscoresError(
          `Player "${player.rsn}" is not ranked on the OSRS hiscores — ensure the RSN is correct and the account has played enough to appear on the hiscores`
        );
      }
      if (effectiveData.updatedAt < notBefore) {
        throw new Error(`The hiscores for "${player.rsn}" are out of date`);
      }
      // start is insert-if-absent by default; retakeExisting (activation
      // only) clears any pre-existing start row first so it's replaced.
      if (retakeExisting) await clearStartSnapshot(player.id);
      await savePlayerSnapshot(player.id, "start", effectiveData);
      await savePlayerSnapshot(player.id, "current", effectiveData);
      return rsnCheck.renamed ? rsnCheck.newRsn! : player.rsn;
    }
  );

  const results = toPlayerSnapshotResults(players, settled);
  const failed = results.filter((r) => !r.ok).map((r) => r.error!);
  const succeeded = results.filter((r) => r.ok).length;

  // Separate phase, strictly after the main-account pass above — keeps peak
  // in-flight OSRS requests capped at HISCORE_CONCURRENCY at any instant
  // rather than adding a second concurrent pool on top. Side accounts get
  // the same retakeExisting treatment as their parent — they feed the same
  // team-total math (services/completionEngine.ts), so an activation must
  // rebaseline them too, not just the primary account.
  const sideResults = await snapshotAllSideAccounts(
    bingoId,
    players,
    ["start", "current"],
    source,
    retakeExisting,
    notBefore
  );

  return { succeeded, failed, results, sideResults };
}

/** Takes start + current snapshots for every player currently in a bingo (and their side accounts). */
export async function takeActivationSnapshots(
  bingoId: string,
  source: RsnChangeSource = "drafter"
): Promise<{
  succeeded: number;
  failed: string[];
  results: PlayerSnapshotResult[];
  sideResults: SideSnapshotResult[];
}> {
  const players = await getBingoPlayers(bingoId);
  // retakeExisting: true — see snapshotStartAndCurrent's doc comment.
  // Activation is the only call site that should ever move an existing
  // start baseline.
  return snapshotStartAndCurrent(bingoId, players, source, true);
}

function toPlayerSnapshotResults(
  players: BingoPlayer[],
  settled: PromiseSettledResult<string>[]
): PlayerSnapshotResult[] {
  return players.map((player, i) => {
    const r = settled[i];
    // r.value is the (possibly WOM-auto-renamed) rsn the snapshot actually
    // succeeded under — prefer it over the stale players[] entry so callers
    // reporting results see the current name, not the one that just 404'd.
    if (r.status === "fulfilled")
      return { rsn: r.value, playerId: player.id, ok: true };
    return {
      rsn: player.rsn,
      playerId: player.id,
      ok: false,
      error: r.reason?.message ?? "Unknown error",
      notFound: r.reason instanceof NotOnHiscoresError,
    };
  });
}

function toWaitingAccounts(
  results: Array<{ rsn: string; ok: boolean; notFound?: boolean }>
): WaitingAccount[] {
  return results
    .filter((r) => !r.ok)
    .map((r) => ({ rsn: r.rsn, found: !r.notFound }));
}

export interface ActivationOutcome {
  /** True once the bingo actually flipped draft -> active on this call. */
  activated: boolean;
  /**
   * True when activation was withheld because an account has no starting score
   * and `force` was not set. The next attempt fetches every score again, since
   * the starting score has to match the moment the bingo starts.
   */
  blocked: boolean;
  /** Main and side accounts whose starting score did not load. */
  waitingFor: WaitingAccount[];
  succeeded: number;
  failed: string[];
  results: PlayerSnapshotResult[];
  sideResults: SideSnapshotResult[];
}

/**
 * Takes activation snapshots for a bingo, then atomically flips it from
 * draft -> active via the activate_bingo RPC. If any main or side account has
 * no starting score, the bingo stays a draft (`blocked: true`) and the accounts
 * are stored on it for admins to see. Side accounts count too: they add to the
 * team total, so a missing start would silently drop their gains.
 *
 * Only an admin request can pass `force`. The cron never does and tries again
 * instead (services/playerSnapshotCron.ts).
 *
 * `activated` is also false if this call lost the race (bingo was already
 * active or not a draft) — check `blocked` to tell the two cases apart.
 */
export async function activateBingoWithSnapshots(
  bingoId: string,
  options: { force?: boolean; source?: RsnChangeSource } = {}
): Promise<ActivationOutcome> {
  const { force = false, source = "drafter" } = options;
  const snapshots = await takeActivationSnapshots(bingoId, source);
  const waitingFor = toWaitingAccounts([
    ...snapshots.results,
    ...snapshots.sideResults,
  ]);

  if (waitingFor.length > 0 && !force) {
    await recordStartWait(bingoId, waitingFor);
    return { ...snapshots, activated: false, blocked: true, waitingFor };
  }

  const activated = await activateBingo(bingoId);
  return { ...snapshots, activated, blocked: false, waitingFor };
}

export interface BaselineFill {
  /** Main accounts that had no starting score when this call began. */
  missingPlayers: number;
  succeeded: number;
  failed: string[];
  results: PlayerSnapshotResult[];
  sideResults: SideSnapshotResult[];
}

/**
 * Takes a starting score for every account in a running bingo that has none,
 * such as one that joined while the hiscores were down. Existing starting
 * scores never move.
 */
export async function fillMissingBaselines(
  bingoId: string,
  source: RsnChangeSource
): Promise<BaselineFill> {
  const [players, sides] = await Promise.all([
    getPlayersMissingStartSnapshot(bingoId),
    getSideAccountsMissingStartSnapshot(bingoId),
  ]);
  const main = await snapshotStartAndCurrent(bingoId, players, source);
  // snapshotStartAndCurrent already covered the side accounts of `players`.
  const covered = new Set(players.map((p) => p.id));
  const otherSides = await snapshotSideAccountTasks(
    sides.filter((s) => !covered.has(s.playerId)),
    ["start", "current"],
    source,
    false,
    new Date()
  );
  return {
    ...main,
    missingPlayers: players.length,
    sideResults: [...main.sideResults, ...otherSides],
  };
}

/** RuneScape names in a bingo that have no starting score. */
export async function listMissingBaselines(bingoId: string): Promise<string[]> {
  const [players, sides] = await Promise.all([
    getPlayersMissingStartSnapshot(bingoId),
    getSideAccountsMissingStartSnapshot(bingoId),
  ]);
  return [
    ...players.map((p) => p.rsn),
    ...sides.map((s) => s.sideAccount.rsn),
  ];
}
