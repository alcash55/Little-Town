import {
  claimFinalRefresh,
  finishFinalRefresh,
  listDueFinalRefreshes,
  type DueFinalRefresh,
} from "../db/finalScoreRefresh.js";
import {
  getAllPlayerSnapshots,
  getAllSideAccounts,
  getSideAccountSnapshotsBulk,
  type BingoPlayer,
} from "../db/players.js";
import { HISCORE_CONCURRENCY, mapWithConcurrency } from "../lib/concurrency.js";
import { refreshCurrentScore } from "./currentScore.js";
import {
  snapshotSideAccountTasks,
  type SideAccountSnapshotTask,
} from "./sideAccountSnapshots.js";

const MAX_ATTEMPTS = 3;
/** Shorter than the cron interval, so each tick can make the next attempt. */
const RETRY_DELAY_MS = 10 * 60 * 1000;
/**
 * Hiscores only give totals as of now. After this long, a refresh would add
 * too much play from after the event, so the last saved scores stand.
 */
const WINDOW_MS = 60 * 60 * 1000;

interface OpenAccounts {
  players: BingoPlayer[];
  sides: SideAccountSnapshotTask[];
}

/** Accounts whose current score is older than the end of the event. */
async function findOpenAccounts(
  bingoId: string,
  requestedAt: Date
): Promise<OpenAccounts> {
  const [roster, sidesByPlayer] = await Promise.all([
    getAllPlayerSnapshots(bingoId),
    getAllSideAccounts(bingoId),
  ]);
  const sides = Object.entries(sidesByPlayer).flatMap(([playerId, accounts]) =>
    accounts.map((sideAccount) => ({ playerId, sideAccount }))
  );
  const sideScores = await getSideAccountSnapshotsBulk(
    sides.map((s) => s.sideAccount.id)
  );
  const isOpen = (current: { taken_at: string } | null | undefined) =>
    !current || new Date(current.taken_at) < requestedAt;
  return {
    players: roster.filter((r) => isOpen(r.current)).map((r) => r.player),
    sides: sides.filter((s) =>
      isOpen(sideScores.get(s.sideAccount.id)?.current)
    ),
  };
}

async function refreshOpenAccounts(
  bingoId: string,
  requestedAt: Date
): Promise<void> {
  const { players, sides } = await findOpenAccounts(bingoId, requestedAt);
  const results = await mapWithConcurrency(
    players,
    HISCORE_CONCURRENCY,
    (player) => refreshCurrentScore(player, requestedAt)
  );
  for (const result of results) {
    if (result.status === "rejected")
      console.warn("[finalScoreRefresh] Attempt failed:", result.reason);
  }
  await snapshotSideAccountTasks(
    sides,
    ["current"],
    "cron",
    false,
    requestedAt
  );
}

async function runOne(refresh: DueFinalRefresh, now: Date): Promise<void> {
  const requestedAt = new Date(refresh.requestedAt);
  const plannedEnd = refresh.endDate ? Date.parse(refresh.endDate) : Infinity;
  const endedAt = Math.min(plannedEnd, requestedAt.getTime());
  const outOfTime = now.getTime() > endedAt + WINDOW_MS;
  let attempts = refresh.attempts;

  if (!outOfTime && attempts < MAX_ATTEMPTS) {
    const nextAt = new Date(now.getTime() + RETRY_DELAY_MS);
    if (!(await claimFinalRefresh(refresh.id, attempts, nextAt))) return;
    attempts++;
    await refreshOpenAccounts(refresh.id, requestedAt);
  }

  const open = await findOpenAccounts(refresh.id, requestedAt);
  const missing = [
    ...open.players.map((p) => p.rsn),
    ...open.sides.map((s) => s.sideAccount.rsn),
  ];
  if (missing.length && !outOfTime && attempts < MAX_ATTEMPTS) return;

  await finishFinalRefresh(refresh.id, missing, now);
  console.log(
    `[finalScoreRefresh] Scores for "${refresh.name}" are final.` +
      (missing.length ? ` Kept the last score for: ${missing.join(", ")}` : "")
  );
}

/** Makes the next attempt for every ended bingo that still needs one. */
export async function runFinalScoreRefreshes(
  now: Date = new Date()
): Promise<void> {
  for (const refresh of await listDueFinalRefreshes(now)) {
    try {
      await runOne(refresh, now);
    } catch (e) {
      console.error(
        `[finalScoreRefresh] Attempt for "${refresh.name}" failed:`,
        e
      );
    }
  }
}
