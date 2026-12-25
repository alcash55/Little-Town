import {
  getAllSideAccounts,
  savePlayerSnapshot,
  type BingoPlayer,
} from "../db/players.js";
import { HISCORE_CONCURRENCY, mapWithConcurrency } from "../lib/concurrency.js";
import { hiscores } from "./hiscores.js";

/** How long an admin waits for fresh scores before the move goes ahead. */
const MAX_WAIT_MS = 20_000;

export interface TeamMove {
  player: BingoPlayer;
  /** The team they are going to, or null for no team. */
  teamId: string | null;
}

/**
 * Loads fresh scores for everyone about to leave a team in a running bingo.
 * The database splits a player's gains at their last saved score, so without
 * this the new team would get what was earned since the last cron run.
 *
 * Never throws. An account whose hiscores fail or take too long is split at its
 * last saved score instead, so an outage cannot block a team change.
 */
export async function saveScoresBeforeMove(
  bingo: { id: string; status?: string },
  moves: TeamMove[],
  maxWaitMs = MAX_WAIT_MS
): Promise<void> {
  if (bingo.status !== "active") return;
  const leaving = moves.filter(
    ({ player, teamId }) => player.team_id && player.team_id !== teamId
  );
  if (!leaving.length) return;

  const work = refreshAccounts(
    bingo.id,
    leaving.map(({ player }) => player)
  ).catch((e) => console.warn("[teamMoves] Scores not refreshed:", e));
  let timer: NodeJS.Timeout | undefined;
  const deadline = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, maxWaitMs);
  });
  await Promise.race([work, deadline]);
  clearTimeout(timer);
}

async function refreshAccounts(
  bingoId: string,
  players: BingoPlayer[]
): Promise<void> {
  const notBefore = new Date();
  const sideAccounts = await getAllSideAccounts(bingoId);
  const accounts = players.flatMap((player) => [
    { playerId: player.id, rsn: player.rsn, sideAccountId: undefined },
    ...(sideAccounts[player.id] ?? []).map((side) => ({
      playerId: player.id,
      rsn: side.rsn,
      sideAccountId: side.id,
    })),
  ]);
  const results = await mapWithConcurrency(
    accounts,
    HISCORE_CONCURRENCY,
    async ({ playerId, rsn, sideAccountId }) => {
      const data = await hiscores(rsn, { notBefore });
      if (!data) throw new Error("not on the hiscores");
      await savePlayerSnapshot(playerId, "current", data, sideAccountId);
    }
  );
  results.forEach((result, i) => {
    if (result.status === "rejected")
      console.warn(
        `[teamMoves] "${accounts[i].rsn}" is split at its last saved score:`,
        result.reason
      );
  });
}
