import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from '@testing-library/react';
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
});
