import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, waitFor } from '@testing-library/react';
import { installServer, mountDrafter, reloadViaRemove } from './drafterTestServer';

vi.mock('../../../../utils/fetchWithAuth', () => ({ fetchWithAuth: vi.fn() }));

import { fetchWithAuth } from '../../../../utils/fetchWithAuth';

beforeEach(() => {
  vi.mocked(fetchWithAuth).mockReset();
});

describe('roster reload failure', () => {
  it('shows an error and retries the load when reload after a remove fails', async () => {
    const server = installServer({
      teams: ['red'],
      players: [
        { rsn: 'Bob', team: null },
        { rsn: 'Eve', team: null },
      ],
    });
    const hook = await mountDrafter();
    const { result } = hook;

    server.failPlayersGet = true;
    await reloadViaRemove(hook, 'Eve');
    expect(result.current.playersError).toMatch(/could not refresh the roster/i);
    expect(result.current.players.map((p) => p.rsn)).toContain('Eve');

    server.failPlayersGet = false;
    await act(async () => {
      await result.current.reloadPlayers();
    });
    expect(result.current.playersError).toBeNull();
    expect(result.current.players.map((p) => p.rsn)).toEqual(['Bob']);
  });

  it.each(['failTeamsGet', 'failPlayersGet'] as const)(
    'blocks Submit until a retry works when the reload after Reset fails (%s)',
    async (failure) => {
      const server = installServer({
        teams: ['red'],
        players: [
          { rsn: 'Bob', team: 'red' },
          { rsn: 'Eve', team: 'red' },
        ],
      });
      const { result } = await mountDrafter();
      for (const p of server.players) server.setTeam(p.rsn, null);
      server[failure] = true;
      await act(async () => {
        await result.current.resetDraft();
      });
      expect(result.current.playersError).toMatch(/could not refresh the roster/i);
      expect(result.current.submitTeamsDisabled).toBe(true);

      server[failure] = false;
      await act(async () => {
        await result.current.reloadPlayers();
      });
      expect(result.current.playersError).toBeNull();
      expect(result.current.draftItems).toEqual({ pool: ['Bob', 'Eve'], red: [] });
    },
  );

  it('recovers when the first team load fails and a retry works', async () => {
    const server = installServer({ teams: ['red'], players: [{ rsn: 'Bob', team: 'red' }] });
    server.failTeamsGet = true;
    const { result } = await mountDrafter();
    expect(result.current.bingoError).not.toBeNull();

    server.failTeamsGet = false;
    await act(async () => {
      await result.current.reloadPlayers();
    });
    expect(result.current.bingoError).toBeNull();
    expect(result.current.draftItems['red']).toEqual(['Bob']);
  });
});

describe('overlapping roster reloads', () => {
  it('ignores an older reload that lands after a newer one', async () => {
    const server = installServer({
      teams: ['red', 'green'],
      players: [{ rsn: 'Bob', team: null }],
    });
    const { result } = await mountDrafter();

    const gate = Promise.withResolvers<void>();
    let held = false;
    server.delay = ({ url }) => {
      if (held || !url.includes('/bingo/players')) return undefined;
      held = true;
      return gate.promise;
    };
    let older: Promise<unknown> = Promise.resolve();
    act(() => {
      older = result.current.reloadPlayers();
    });
    await waitFor(() => expect(held).toBe(true));

    act(() => result.current.setDraftItems({ pool: [], red: ['Bob'], green: [] }));
    await act(async () => {
      await result.current.submitDraft();
    });
    await act(async () => {
      gate.resolve();
      await older;
    });

    expect(result.current.draftItems['red']).toEqual(['Bob']);
    expect(result.current.submitSuccess).toBe(true);
    expect(result.current.loadingPlayers).toBe(false);
  });

  it('keeps Submit blocked while the newest reload is still running', async () => {
    const server = installServer({
      teams: ['red', 'green'],
      players: [{ rsn: 'Bob', team: 'red' }],
    });
    const { result } = await mountDrafter();
    act(() => result.current.setDraftItems({ pool: [], red: [], green: ['Bob'] }));
    expect(result.current.submitTeamsDisabled).toBe(false);

    const gate = Promise.withResolvers<void>();
    server.delay = () => gate.promise;
    let newest: Promise<unknown> = Promise.resolve();
    act(() => {
      newest = result.current.reloadPlayers();
    });
    expect(result.current.submitTeamsDisabled).toBe(true);
    await act(async () => {
      gate.resolve();
      await newest;
    });
    expect(result.current.submitTeamsDisabled).toBe(false);
  });
});
