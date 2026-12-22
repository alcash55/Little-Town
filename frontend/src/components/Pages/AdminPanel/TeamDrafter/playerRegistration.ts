import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { getApiOrigin } from '../../../../utils/getApiOrigin';
import { adminUrl, responseErrorMessage } from './drafterApi';
import type { AddResult } from './drafterTypes';

const BATCH_SIZE = 5;

interface NameChange {
  oldName: string;
  newName: string;
  status: string;
}

/**
 * Parse CSV textarea input into a list of RSN strings.
 * Accepts comma-separated, newline-separated, or a mix.
 * Trims whitespace and filters empties.
 */
export function parseCsv(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** De-duplicate case-insensitively, keeping the first-seen casing. */
export function uniqueRsns(rsns: string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const rsn of rsns) {
    const key = rsn.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(rsn);
  }
  return unique;
}

/**
 * Checks WOM for a name change for the given RSN.
 * Returns the newName if a recent approved/pending change is found, else null.
 */
async function checkWomNameChange(rsn: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://api.wiseoldman.net/v2/names?username=${encodeURIComponent(rsn)}&limit=5`,
      { headers: { Accept: 'application/json', 'User-Agent': 'LittleTown/1.0' } },
    );
    if (!res.ok) return null;
    const data: NameChange[] = await res.json();
    if (!Array.isArray(data)) return null;
    // Prefer approved over pending; within each status take the most recent (first).
    const match =
      data.find((n) => n.status === 'approved') ?? data.find((n) => n.status === 'pending');
    // The RSN we searched was the OLD name, so return the new one.
    return match?.newName ?? null;
  } catch {
    return null;
  }
}

async function postPlayer(rsn: string): Promise<string | null> {
  const res = await fetchWithAuth(adminUrl('/bingo/players'), {
    method: 'POST',
    body: JSON.stringify({ rsn }),
  });
  return res.ok ? null : responseErrorMessage(res);
}

/**
 * Try to register a single RSN. On hiscore 404, consults WOM for a name
 * change and retries with the new name if found.
 */
async function tryAddPlayer(rsn: string): Promise<AddResult> {
  const hiscoreRes = await fetchWithAuth(
    `${getApiOrigin()}/api/hiscores/${encodeURIComponent(rsn)}`,
  );

  if (hiscoreRes.ok) {
    const failure = await postPlayer(rsn);
    return failure === null ? { status: 'ok' } : { status: 'error', message: failure };
  }

  const newRsn = await checkWomNameChange(rsn);
  if (!newRsn) {
    return { status: 'error', message: 'not found on OSRS hiscores and no name change found' };
  }
  const failure = await postPlayer(newRsn);
  if (failure !== null) return { status: 'error', message: failure };
  return { status: 'renamed', originalRsn: rsn, newRsn };
}

async function tryAddPlayerSafely(rsn: string): Promise<AddResult> {
  try {
    return await tryAddPlayer(rsn);
  } catch (error) {
    return { status: 'error', message: String(error) };
  }
}

/**
 * Registers every RSN in batches of 5 so we don't fan out an unbounded
 * number of requests at once.
 */
export async function registerRsns(rsns: string[]): Promise<Record<string, AddResult>> {
  const results: Record<string, AddResult> = {};
  for (let i = 0; i < rsns.length; i += BATCH_SIZE) {
    const batch = rsns.slice(i, i + BATCH_SIZE);
    const settled = await Promise.all(batch.map(tryAddPlayerSafely));
    batch.forEach((rsn, index) => {
      const result = settled.at(index);
      if (result) results[rsn] = result;
    });
  }
  return results;
}
