import { getDb } from "./client.js";

/** A finished bingo whose last score refresh is still open. */
export interface DueFinalRefresh {
  id: string;
  name: string;
  endDate: string | null;
  requestedAt: string;
  attempts: number;
}

export async function listDueFinalRefreshes(
  now: Date
): Promise<DueFinalRefresh[]> {
  const { data, error } = await getDb()
    .from("bingos")
    .select(
      "id, name, end_date, final_refresh_requested_at, final_refresh_attempts"
    )
    .not("final_refresh_requested_at", "is", null)
    .is("final_refresh_finished_at", null)
    .lte("final_refresh_next_at", now.toISOString());
  if (error)
    throw new Error(`Failed to list last score refreshes: ${error.message}`);
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    endDate: row.end_date,
    requestedAt: row.final_refresh_requested_at,
    attempts: row.final_refresh_attempts,
  }));
}

/**
 * Takes the next attempt. The attempt is counted before any request goes out,
 * so a crash halfway through still uses one up. Returns false when another
 * caller already took it.
 */
export async function claimFinalRefresh(
  bingoId: string,
  attempts: number,
  nextAt: Date
): Promise<boolean> {
  const { data, error } = await getDb()
    .from("bingos")
    .update({
      final_refresh_attempts: attempts + 1,
      final_refresh_next_at: nextAt.toISOString(),
    })
    .eq("id", bingoId)
    .eq("final_refresh_attempts", attempts)
    .not("final_refresh_requested_at", "is", null)
    .is("final_refresh_finished_at", null)
    .select("id")
    .maybeSingle();
  if (error)
    throw new Error(`Failed to claim last score refresh: ${error.message}`);
  return Boolean(data);
}

/** Closes the result. `missing` names the accounts that kept their last score. */
export async function finishFinalRefresh(
  bingoId: string,
  missing: string[],
  now: Date
): Promise<void> {
  const { error } = await getDb()
    .from("bingos")
    .update({
      final_refresh_finished_at: now.toISOString(),
      final_refresh_missing: missing,
    })
    .eq("id", bingoId)
    .not("final_refresh_requested_at", "is", null)
    .is("final_refresh_finished_at", null);
  if (error)
    throw new Error(`Failed to finish last score refresh: ${error.message}`);
}
