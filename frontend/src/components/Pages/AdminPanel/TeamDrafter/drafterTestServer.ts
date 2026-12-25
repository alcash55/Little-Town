import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { useTeamDrafter, type TeamDrafterState } from './useTeamDrafter';

// Test double for the admin API, shared by the drafter specs. Each spec
// mocks '../../../../utils/fetchWithAuth' itself so the mock is hoisted.
const mockedFetch = vi.mocked(fetchWithAuth);

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

function json(status: number, body: Json): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

export interface ServerPlayer {
  rsn: string;
  team: string | null;
  captain?: string | null;
}

interface Assignment {
  rsn: string;
  teamId: string | null;
}

/** A fake roster. Tests mutate it to play "another admin". */
export interface FakeServer {
  teams: string[];
  players: ServerPlayer[];
  /** Assignments from the last POST /bingo/draft. */
  posted: Assignment[];
  failPlayersGet: boolean;
  failTeamsGet: boolean;
  /** Answers the way the backend does before anyone has created a bingo. */
  noBingo: boolean;
  /** RSNs the next draft POSTs report as failed. */
  draftFailures: string[];
  setTeam: (rsn: string, team: string | null) => void;
  /** Holds back a response that was already read, so a later request can finish first. */
  delay?: (call: Call) => Promise<void> | undefined;
}

interface Call {
  method: string;
  url: string;
  body: string;
}

function playersBody(players: ServerPlayer[]): Json {
  return players.map((p) => ({
    player: {
      id: `id-${p.rsn}`,
      bingo_id: 'b1',
      team_id: p.team,
      captain_team_id: p.captain ?? null,
      rsn: p.rsn,
      registered_by: null,
      registered_at: '2026-01-01',
    },
  }));
}

function postDraft(server: FakeServer, body: string): Response {
  server.posted = JSON.parse(body);
  // The backend checks every team before it writes anything.
  if (server.posted.some(({ teamId }) => teamId !== null && !server.teams.includes(teamId))) {
    return json(400, { success: false, error: 'Every teamId must be a team in this bingo' });
  }
  const captainOf = (rsn: string) => server.players.find((p) => p.rsn === rsn)?.captain ?? null;
  const displaced = server.posted.filter(({ rsn, teamId }) => {
    const captain = captainOf(rsn);
    return captain !== null && captain !== teamId;
  });
  if (displaced.length) {
    const names = displaced.map(({ rsn }) => rsn).join(', ');
    return json(409, {
      success: false,
      error: `Nothing was saved because this draft takes a captain off their team: ${names}. Check the board and submit again.`,
    });
  }
  const failures = new Set(server.draftFailures);
  for (const { rsn, teamId } of server.posted) {
    if (!failures.has(rsn)) server.setTeam(rsn, teamId);
  }
  const failed = server.draftFailures.map((rsn) => `Failed to update team for "${rsn}": boom`);
  return json(200, { success: true, data: { succeeded: 0, failed } });
}

type Handler = (server: FakeServer, call: Call) => Response | null;

const handlers: Handler[] = [
  (server, { method, url }) => {
    if (method !== 'GET' || !url.includes('/bingo/details')) return null;
    if (server.failTeamsGet) return json(500, { error: 'down' });
    if (server.noBingo) return json(200, { success: true, data: null });
    const teamObjects = server.teams.map((id, sortOrder) => ({ id, name: id, sortOrder }));
    return json(200, { data: { id: 'b1', teamObjects } });
  },
  (server, { method, url }) => {
    if (method !== 'GET' || !url.includes('/bingo/players')) return null;
    if (server.failPlayersGet) return json(500, { error: 'down' });
    if (server.noBingo) return json(404, { success: false, error: 'No bingo found' });
    return json(200, { data: playersBody(server.players) });
  },
  (server, { method, url }) => {
    if (method !== 'DELETE' || !url.includes('/bingo/players/')) return null;
    const rsn = decodeURIComponent(url.split('/bingo/players/')[1] ?? '');
    server.players = server.players.filter((p) => p.rsn !== rsn);
    return json(200, { data: {} });
  },
  (server, { method, url, body }) =>
    method === 'POST' && url.endsWith('/bingo/draft') ? postDraft(server, body) : null,
];

function route(server: FakeServer, call: Call): Response {
  for (const handler of handlers) {
    const response = handler(server, call);
    if (response) return response;
  }
  return json(200, { data: [] });
}

export function installServer(initial: { teams: string[]; players: ServerPlayer[] }): FakeServer {
  const server: FakeServer = {
    teams: initial.teams,
    players: initial.players,
    posted: [],
    failPlayersGet: false,
    failTeamsGet: false,
    noBingo: false,
    draftFailures: [],
    setTeam: (rsn, team) => {
      server.players = server.players.map((p) => (p.rsn === rsn ? { ...p, team } : p));
    },
  };
  mockedFetch.mockImplementation(async (url: string, options?: RequestInit) => {
    const call = { url, method: options?.method ?? 'GET', body: String(options?.body) };
    const response = route(server, call);
    await server.delay?.(call);
    return response;
  });
  return server;
}

export type DrafterHook = ReturnType<typeof renderHook<TeamDrafterState, unknown>>;

export async function mountDrafter(): Promise<DrafterHook> {
  const hook = renderHook(() => useTeamDrafter());
  await waitFor(() => expect(hook.result.current.loadingPlayers).toBe(false));
  await waitFor(() => expect(hook.result.current.players.length).toBeGreaterThan(0));
  return hook;
}

/** Removing a player is the simplest action that reloads the roster. */
export async function reloadViaRemove(hook: DrafterHook, rsn: string): Promise<void> {
  await act(async () => {
    await hook.result.current.removePlayer(rsn);
  });
}
