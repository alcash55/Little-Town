import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useBingoOverview } from './useBingoOverview';

// The hook goes through fetchWithAuth for every request — mocked here so
// these tests never touch the network and can assert on exactly which
// endpoints get hit on each 45s poll tick (TEAM-BRIEF.md contract 6).
vi.mock('../../../../utils/fetchWithAuth', () => ({
  fetchWithAuth: vi.fn(),
}));

import { fetchWithAuth } from '../../../../utils/fetchWithAuth';

const mockedFetchWithAuth = vi.mocked(fetchWithAuth);

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

const jsonResponse = (body: JsonValue) => new Response(JSON.stringify(body), { status: 200 });

/**
 * Routes every fetchWithAuth call by matching the URL's path suffix, so the
 * mock doesn't have to care about call ORDER (Promise.all fires several of
 * these concurrently every tick).
 */
function installRouter(overrides: Record<string, JsonValue> = {}) {
  const defaults = {
    '/bingo/details': {
      data: { id: 'bingo-1', name: 'Test Bingo', status: 'active', teamObjects: [] },
    },
    '/bingo/players': { data: [] },
    '/bingo/board': { data: [] },
    '/bingo/player-stats': { data: [] },
    '/bingo/team-stats': { data: [] },
    '/bingo/screenshots/pending': { data: [] },
    '/health/dependencies': { services: [] },
    '/bingo-1/conflicts': { conflicts: [] },
    ...overrides,
  };

  mockedFetchWithAuth.mockImplementation(async (url: string) => {
    const match = Object.entries(defaults).find(([suffix]) => url.includes(suffix));
    if (!match) return jsonResponse({ data: [] });
    return jsonResponse(match[1]);
  });
}

/** Count of calls whose URL matches `pathSuffix` since the last reset. */
const callCountFor = (pathSuffix: string) =>
  mockedFetchWithAuth.mock.calls.filter(([url]) => url.includes(pathSuffix)).length;

beforeEach(() => {
  mockedFetchWithAuth.mockReset();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('useBingoOverview polling (TEAM-BRIEF.md contract 6)', () => {
  it('fetches player-stats on initial mount', async () => {
    installRouter();
    renderHook(() => useBingoOverview());

    await vi.waitFor(() => expect(callCountFor('/bingo/player-stats')).toBeGreaterThan(0));
  });

  // Regression test: fetchPlayerStats was missing from the 45s poll tick's
  // Promise.all (bug-report investigation, H1 follow-up on Alex's "still
  // broken" report) — every OTHER card on the page (pending screenshots,
  // dependency health, conflicts, team-stats) refreshed automatically every
  // 45s, but Player Stats silently sat on whatever it fetched at mount,
  // even after an admin backfilled attribution elsewhere and came back to
  // an already-open tab. This proves the poll tick now includes it.
  it('re-fetches player-stats on every 45s poll tick, not just at mount', async () => {
    installRouter();
    renderHook(() => useBingoOverview());

    await vi.waitFor(() => expect(callCountFor('/bingo/player-stats')).toBeGreaterThan(0));
    const afterMount = callCountFor('/bingo/player-stats');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });

    expect(callCountFor('/bingo/player-stats')).toBeGreaterThan(afterMount);
  });

  it('keeps polling team-stats too (pre-existing behavior, not regressed by the fix above)', async () => {
    installRouter();
    renderHook(() => useBingoOverview());

    await vi.waitFor(() => expect(callCountFor('/bingo/team-stats')).toBeGreaterThan(0));
    const afterMount = callCountFor('/bingo/team-stats');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });

    expect(callCountFor('/bingo/team-stats')).toBeGreaterThan(afterMount);
  });

  it('does not poll while the tab is hidden', async () => {
    installRouter();
    renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(callCountFor('/bingo/player-stats')).toBeGreaterThan(0));
    const afterMount = callCountFor('/bingo/player-stats');

    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(90_000);
    });

    expect(callCountFor('/bingo/player-stats')).toBe(afterMount);

    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });

  // #45: an idle admin tab (nothing on the page actually changing) used to
  // poll at a flat 45s forever. This proves consecutive unchanged ticks back
  // off past that floor instead of holding it.
  //
  // Tick 1 has nothing to compare against yet (the fingerprint from the
  // mount-time fetch was never recorded as "last tick's" fingerprint), so
  // it always fires at the floor and only establishes the baseline. Tick 2
  // is the first one that can actually observe "unchanged" and starts the
  // backoff — every tick after that widens the interval further as long as
  // the mocked data keeps returning identically.
  it('backs off the poll interval on consecutive unchanged ticks', async () => {
    installRouter();
    renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(callCountFor('/bingo/player-stats')).toBeGreaterThan(0));
    const afterMount = callCountFor('/bingo/player-stats');

    // Tick 1 (45s): baseline only, still at the floor.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });
    expect(callCountFor('/bingo/player-stats')).toBe(afterMount + 1);

    // Tick 2 (45s more): unchanged vs. tick 1, still at the floor — this is
    // the tick that starts widening the interval for tick 3.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });
    expect(callCountFor('/bingo/player-stats')).toBe(afterMount + 2);

    // Tick 3 would fire at a flat 45s but shouldn't yet — the interval
    // widened after tick 2.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });
    expect(callCountFor('/bingo/player-stats')).toBe(afterMount + 2);

    // Advancing well past the widened interval does eventually fire it.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120_000);
    });
    expect(callCountFor('/bingo/player-stats')).toBe(afterMount + 3);
  });

  it('resets the poll interval back to the floor once something changes', async () => {
    installRouter();
    renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(callCountFor('/bingo/player-stats')).toBeGreaterThan(0));

    // Back off for two unchanged ticks.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200_000);
    });
    const afterBackoff = callCountFor('/bingo/player-stats');

    // Something changes server-side (a new pending screenshot).
    installRouter({
      '/bingo/screenshots/pending': { data: [{ id: 'sub-1' }] },
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(200_000);
    });
    const afterChange = callCountFor('/bingo/player-stats');
    expect(afterChange).toBeGreaterThan(afterBackoff);

    // A flat 45s tick fires again now, which wouldn't happen if backoff had
    // stuck at its widened interval.
    const beforeFloorCheck = callCountFor('/bingo/player-stats');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });
    expect(callCountFor('/bingo/player-stats')).toBeGreaterThan(beforeFloorCheck);
  });
});

describe('useBingoOverview KPI totals — attribution-gap fallback', () => {
  it('surfaces unattributedTiles from team-stats so the BingoOverview banner can render', async () => {
    installRouter({
      '/bingo/team-stats': {
        data: [
          {
            teamId: 't1',
            teamName: 'Team 1',
            tilesCompleted: 1,
            totalPoints: 20,
            unattributedTiles: 0,
            unattributedPoints: 0,
          },
          {
            teamId: 't2',
            teamName: 'Team 2',
            tilesCompleted: 1,
            totalPoints: 20,
            unattributedTiles: 1,
            unattributedPoints: 20,
          },
          {
            teamId: 't3',
            teamName: 'Team 3',
            tilesCompleted: 1,
            totalPoints: 20,
            unattributedTiles: 1,
            unattributedPoints: 20,
          },
        ],
      },
    });

    const { result } = renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.teamStats.reduce((sum, t) => sum + t.unattributedTiles, 0)).toBe(2);
  });
});

// TEAM-BRIEF.md Sprint 13, Track A item 1 (frozen contract) / Track B item
// 3: team-stats additionally returns `unresolvableTiles` — trackable-type
// tiles the completion engine couldn't map to a hiscore metric (Track A has
// shipped this server-side — see backend/src/routes/admin.ts's team-stats
// handler and services/completionEngine.ts). These tests fake the
// fetchWithAuth response shape (standard mock-the-network-layer pattern
// used throughout this file) to exercise the hook's parsing/fallback logic
// in isolation.
describe('useBingoOverview — unresolvable tiles warning (TEAM-BRIEF.md Sprint 13)', () => {
  it('surfaces unresolvableTiles from team-stats', async () => {
    installRouter({
      '/bingo/team-stats': {
        data: [],
        unresolvableTiles: [{ id: 'tile-9', task: 'Kill the big boss thing', type: 'Kill Count' }],
      },
    });

    const { result } = renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.unresolvableTiles).toEqual([
      { id: 'tile-9', task: 'Kill the big boss thing', type: 'Kill Count' },
    ]);
  });

  it("defaults to an empty list when the field is absent (today's pre-Track-A backend)", async () => {
    installRouter({
      '/bingo/team-stats': { data: [] },
    });

    const { result } = renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.unresolvableTiles).toEqual([]);
  });

  it('resets to empty when team-stats fails to load, rather than keeping a stale list', async () => {
    installRouter();
    // installRouter's suffix-router always returns 200 — override just
    // team-stats here to a real failing Response for this one test.
    mockedFetchWithAuth.mockImplementation(async (url: string) => {
      if (url.includes('/bingo/team-stats')) return new Response('boom', { status: 500 });
      return jsonResponse({ data: [] });
    });

    const { result } = renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.unresolvableTiles).toEqual([]);
  });
});

// TEAM-BRIEF.md Sprint 15, Track A item 3 (frozen contract) / Track B item
// 1: GET /bingo/details stays active|draft-only, so a just-completed bingo
// reports `data: null` there same as "nothing has ever been created" — the
// overview now falls back to GET /bingo/latest to tell the two apart, and
// derives the "Bingo ended with N screenshots awaiting review" banner
// (decision 4a) straight from its own `pendingScreenshots` count.
describe('useBingoOverview — /bingo/latest fallback and ended-banner logic (TEAM-BRIEF.md Sprint 15)', () => {
  it('falls back to /bingo/latest when /bingo/details has no active/draft bingo, resolving a completed bingo, its teams, and the ended-banner count', async () => {
    installRouter({
      '/bingo/details': { data: null },
      '/bingo/latest': {
        data: {
          bingo: {
            id: 'bingo-9',
            name: 'Ended Bingo',
            status: 'complete',
            startDate: '2026-06-01T00:00:00.000Z',
            endDate: '2026-06-30T00:00:00.000Z',
            boardSize: 16,
            teams: ['A', 'B'],
            tasks: [],
            teamObjects: [
              { id: 't1', name: 'A', sortOrder: 1 },
              { id: 't2', name: 'B', sortOrder: 0 },
            ],
          },
          pendingScreenshots: 3,
        },
      },
    });

    const { result } = renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.bingo?.id).toBe('bingo-9');
    expect(result.current.isComplete).toBe(true);
    expect(result.current.latestPendingCount).toBe(3);
    // Sorted by sortOrder, not insertion order.
    expect(result.current.teams.map((t) => t.name)).toEqual(['B', 'A']);
    expect(result.current.permissionDenied).toBe(false);
  });

  it('reports latestPendingCount 0 (no banner) for an active bingo — /latest is never consulted', async () => {
    installRouter();

    const { result } = renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.isComplete).toBe(false);
    expect(result.current.latestPendingCount).toBe(0);
    expect(callCountFor('/bingo/latest')).toBe(0);
  });

  it('resolves bingo: null via /bingo/latest as "genuinely never created", not an error state', async () => {
    installRouter({
      '/bingo/details': { data: null },
      '/bingo/latest': { data: { bingo: null, pendingScreenshots: 0 } },
    });

    const { result } = renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.bingo).toBeNull();
    expect(result.current.error).toBeNull();
    expect(result.current.permissionDenied).toBe(false);
  });

  it('surfaces permissionDenied on a 403 from /bingo/details without falling through to the empty-state copy', async () => {
    installRouter();
    // installRouter's jsonResponse helper always returns 200 — override just
    // /bingo/details here to a real 403, mirroring the raw-mockImplementation
    // pattern used above for team-stats' 500 case.
    mockedFetchWithAuth.mockImplementation(async (url: string) => {
      if (url.includes('/bingo/details')) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 });
      }
      return jsonResponse({ data: [] });
    });

    const { result } = renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.permissionDenied).toBe(true);
    expect(result.current.bingo).toBeNull();
    // Permission-denied short-circuits before /bingo/latest is ever hit.
    expect(callCountFor('/bingo/latest')).toBe(0);
  });

  // Mid-flight contract update from the lead (Sprint 15): player-stats,
  // team-stats, players, and the admin board endpoint resolve via the
  // latest bingo regardless of status now — a complete bingo must show its
  // full final KPIs/points-by-team/player table, not a reduced "ended"
  // overview. This hook never gated those fetches on isActive/isComplete in
  // the first place (they're called unconditionally in the initial-load
  // effect below), so this just proves that stays true once /bingo/details
  // resolves to null and the bingo comes from /bingo/latest instead.
  it('still fetches player-stats/team-stats/players/board normally for a completed bingo — no reduced overview', async () => {
    installRouter({
      '/bingo/details': { data: null },
      '/bingo/latest': {
        data: {
          bingo: {
            id: 'bingo-9',
            name: 'Ended Bingo',
            status: 'complete',
            endDate: '2026-06-30T00:00:00.000Z',
            teamObjects: [],
          },
          pendingScreenshots: 1,
        },
      },
      '/bingo/player-stats': {
        data: [
          {
            rsn: 'Zezima',
            teamName: 'A',
            tilesCompleted: 4,
            totalPoints: 80,
            lastSeen: null,
            sideAccounts: [],
            rsnStale: false,
            rsnStaleSince: null,
          },
        ],
      },
      '/bingo/team-stats': {
        data: [
          {
            teamId: 't1',
            teamName: 'A',
            tilesCompleted: 4,
            totalPoints: 80,
            unattributedTiles: 0,
            unattributedPoints: 0,
          },
        ],
      },
    });

    const { result } = renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.isComplete).toBe(true);
    expect(result.current.playerStats).toHaveLength(1);
    expect(result.current.teamStats).toHaveLength(1);
    expect(callCountFor('/bingo/player-stats')).toBeGreaterThan(0);
    expect(callCountFor('/bingo/team-stats')).toBeGreaterThan(0);
    expect(callCountFor('/bingo/players')).toBeGreaterThan(0);
    expect(callCountFor('/bingo/board')).toBeGreaterThan(0);
  });
});

describe('hiscore history retention metadata', () => {
  it('refreshes the deletion date after extension and clears it for a new bingo', async () => {
    const completed = {
      id: 'bingo-1',
      name: 'Completed bingo',
      status: 'complete',
      teamObjects: [],
    };
    installRouter({
      '/bingo/details': { data: null },
      '/bingo/latest': {
        data: {
          bingo: completed,
          pendingScreenshots: 0,
          historyDeletionAt: '2026-10-22T12:00:00Z',
        },
      },
    });
    const { result, unmount } = renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(result.current.historyDeletionAt).toBe('2026-10-22T12:00:00Z'));
    installRouter({
      '/bingo/details': { data: null },
      '/bingo/latest': {
        data: {
          bingo: completed,
          pendingScreenshots: 0,
          historyDeletionAt: '2026-10-25T12:00:00Z',
        },
      },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });
    expect(result.current.historyDeletionAt).toBe('2026-10-25T12:00:00Z');
    installRouter();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });
    expect(result.current.historyDeletionAt).toBeNull();
    expect(result.current.bingo?.status).toBe('active');
    unmount();
  });

  it('removes an expired notice on the next metadata poll', async () => {
    const bingo = { id: 'bingo-1', name: 'Completed bingo', status: 'complete' };
    installRouter({
      '/bingo/details': { data: null },
      '/bingo/latest': { data: { bingo, historyDeletionAt: '2026-10-22T12:00:00Z' } },
    });
    const { result, unmount } = renderHook(() => useBingoOverview());
    await vi.waitFor(() => expect(result.current.historyDeletionAt).not.toBeNull());
    installRouter({
      '/bingo/details': { data: null },
      '/bingo/latest': { data: { bingo, historyDeletionAt: null } },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });
    expect(result.current.historyDeletionAt).toBeNull();
    unmount();
  });
});
