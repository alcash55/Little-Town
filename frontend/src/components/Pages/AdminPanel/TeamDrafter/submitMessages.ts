import { buildDraftItems, containerHolding, type BingoTeam, type DraftItems } from './drafterTypes';
import type { RosterSnapshot } from './useRosterLoad';

/** The board as it was when the admin pressed Submit. */
export interface DraftAttempt {
  submitted: DraftItems;
  /** The last-saved layout. */
  saved: DraftItems;
  /** The teams on screen. Names of teams deleted since then exist only here. */
  teams: BingoTeam[];
}

/**
 * Explains a rejected submit when teams in it are gone from the server, or
 * null when that was not the cause. The backend checks every team before it
 * writes, so nothing was saved.
 */
export function missingTeamsMessage(
  input: DraftAttempt & { fresh: RosterSnapshot },
): string | null {
  const { submitted, teams, fresh } = input;
  const freshTeamIds = new Set(fresh.teams.map((t) => t.id));
  const missing = teams.filter((t) => submitted[t.id]?.length && !freshTeamIds.has(t.id));
  if (!missing.length) return null;
  const which = missing.length === 1 ? 'this team no longer exists' : 'these teams no longer exist';
  const freshRsns = new Set(fresh.players.map((p) => p.rsn));
  const moved = missing.flatMap((t) => submitted[t.id] ?? []).filter((rsn) => freshRsns.has(rsn));
  const parts = [`Nothing was saved because ${which}: ${missing.map((t) => t.name).join(', ')}.`];
  if (moved.length) parts.push(`Moved back to their saved team or the pool: ${moved.join(', ')}.`);
  return [...parts, 'Check their teams before you submit.'].join(' ');
}

interface PartialFailure extends DraftAttempt {
  failures: string[];
  /** Null when the roster could not be read again, which has its own error. */
  fresh: RosterSnapshot | null;
}

/** What became of the players a submit failed to save, read from the roster fetched after it. */
function failedPlayerDetails(names: string[], input: PartialFailure): string[] {
  const { submitted, saved, fresh } = input;
  if (!fresh) return [];
  const server = buildDraftItems(fresh.players, fresh.teams);
  const placed = names.map((rsn) => {
    const now = containerHolding(server, rsn);
    const wanted = containerHolding(submitted, rsn);
    // Matches the merge after a reload: only a player the user moved keeps
    // the submitted team. Everyone else follows the server.
    const moved = wanted !== undefined && wanted !== containerHolding(saved, rsn);
    return { rsn, now, unsaved: moved && wanted in server && wanted !== now };
  });
  const list = (rows: typeof placed): string => rows.map((row) => row.rsn).join(', ');
  const removed = placed.filter((row) => !row.now);
  const unsaved = placed.filter((row) => row.now && row.unsaved);
  const settled = placed.filter((row) => row.now && row.now !== 'pool' && !row.unsaved);
  // Submit stays disabled while anyone is left in the pool.
  const poolWillEmpty = (server['pool'] ?? []).every((rsn) =>
    unsaved.some((row) => row.rsn === rsn),
  );
  const retry = poolWillEmpty ? 'Submit again to retry.' : 'Empty the pool, then submit again.';
  return [
    removed.length ? `No longer on the roster: ${list(removed)}.` : '',
    settled.length ? `Already on the team shown: ${list(settled)}.` : '',
    unsaved.length ? `Still unsaved: ${list(unsaved)}. ${retry}` : '',
  ].filter(Boolean);
}

/**
 * The backend words each failure as `Failed to update team for "<rsn>": ...`,
 * so a player counts as failed when their quoted RSN appears in a message.
 */
export function partialFailureMessage(input: PartialFailure): string {
  const { submitted, failures } = input;
  const everyone = Object.values(submitted).flat();
  const names = everyone.filter((rsn) => failures.some((text) => text.includes(`"${rsn}"`)));
  const who = names.length ? names.join(', ') : `${failures.length} players`;
  return [
    `Could not save the team for ${who}.`,
    failures.length < everyone.length ? 'Everyone else was saved.' : 'Nothing was saved.',
    ...failedPlayerDetails(names, input),
  ].join(' ');
}
