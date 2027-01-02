import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from '@testing-library/react';
import { installServer, mountDrafter, reloadViaRemove } from './drafterTestServer';

vi.mock('../../../../utils/fetchWithAuth', () => ({ fetchWithAuth: vi.fn() }));

import { fetchWithAuth } from '../../../../utils/fetchWithAuth';

beforeEach(() => {
  vi.mocked(fetchWithAuth).mockReset();
});

describe('roster reload picks up team changes', () => {
  it('drops a team another admin deleted and sends its players to the pool', async () => {
    const server = installServer({
      teams: ['red', 'green'],
      players: [
        { rsn: 'Bob', team: 'green' },
        { rsn: 'Eve', team: null },
      ],
    });
    const hook = await mountDrafter();
    const { result } = hook;
    expect(result.current.draftItems['green']).toEqual(['Bob']);

    server.teams = ['red'];
    server.setTeam('Bob', null);
    await reloadViaRemove(hook, 'Eve');

    expect(result.current.teams.map((t) => t.id)).toEqual(['red']);
    expect(result.current.draftItems).not.toHaveProperty('green');
    expect(result.current.draftItems['pool']).toEqual(['Bob']);
  });
  it('puts a dragged player back with the server when their team was deleted', async () => {
    const server = installServer({
      teams: ['red', 'green'],
      players: [
        { rsn: 'Dora', team: null },
        { rsn: 'Eve', team: null },
      ],
    });
    const hook = await mountDrafter();
    const { result } = hook;
    act(() => {
      result.current.setDraftItems((items) => ({ ...items, pool: ['Eve'], green: ['Dora'] }));
    });
    server.teams = ['red'];
    await reloadViaRemove(hook, 'Eve');

    expect(result.current.draftItems['pool']).toEqual(['Dora']);
    expect(result.current.draftItems).not.toHaveProperty('green');
  });
});
