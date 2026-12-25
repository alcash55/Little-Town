import { savePlayerSnapshot, type BingoPlayer } from "../db/players.js";
import { hiscores } from "./hiscores.js";
import { checkRsnChange } from "./rsnChangeDetection.js";

/**
 * Saves the latest hiscores as a main account's current score and returns the
 * RuneScape name they were saved under, which differs after a confirmed rename.
 *
 * With `notBefore`, hiscores fetched earlier than that count as a failure.
 */
export async function refreshCurrentScore(
  player: BingoPlayer,
  notBefore?: Date
): Promise<string> {
  const data = await hiscores(player.rsn, { notBefore });
  const rsnCheck = await checkRsnChange(player, Boolean(data), "cron");
  const latest = data ?? rsnCheck.hiscoreData ?? null;
  if (!latest) {
    throw new Error(`Player "${player.rsn}" is not ranked on the OSRS hiscores`);
  }
  if (notBefore && latest.updatedAt < notBefore) {
    throw new Error(`The hiscores for "${player.rsn}" are out of date`);
  }
  await savePlayerSnapshot(player.id, "current", latest);
  return rsnCheck.renamed ? rsnCheck.newRsn! : player.rsn;
}
