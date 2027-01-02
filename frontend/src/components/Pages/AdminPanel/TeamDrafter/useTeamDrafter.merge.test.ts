import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from '@testing-library/react';
import { installServer, mountDrafter, reloadViaRemove } from './drafterTestServer';

vi.mock('../../../../utils/fetchWithAuth', () => ({ fetchWithAuth: vi.fn() }));

import { fetchWithAuth } from '../../../../utils/fetchWithAuth';

beforeEach(() => {
  vi.mocked(fetchWithAuth).mockReset();
});

describe('roster reload with an unsaved drag', () => {
  const layout = () =>
    installServer({
      teams: ['red', 'green', 'blue'],
      players: [
        { rsn: 'Bob', team: 'red' },
        { rsn: 'Dora', team: null },
        { rsn: 'Eve', team: null },
      ],
    });

  it("keeps another admin's move of a player the user did not touch", async () => {
    const server = layout();
    const hook = await mountDrafter();
    const { result } = hook;
    act(() => {
      result.current.setDraftItems((items) => ({
        ...items,
        pool: ['Eve'],
        green: ['Dora'],
      }));
    });

    server.setTeam('Bob', 'blue');
    await reloadViaRemove(hook, 'Eve');

    expect(result.current.draftItems['blue']).toEqual(['Bob']);
    expect(result.current.draftItems['red']).toEqual([]);
    expect(result.current.draftItems['green']).toEqual(['Dora']);

    await act(async () => {
      await result.current.submitDraft();
    });
    expect(server.posted).toContainEqual({ rsn: 'Bob', teamId: 'blue' });
  });

  it('keeps the dragged player and lists every player exactly once', async () => {
    const server = layout();
    const hook = await mountDrafter();
    const { result } = hook;
    act(() => {
      result.current.setDraftItems((items) => ({ ...items, pool: ['Eve'], green: ['Dora'] }));
    });
    server.setTeam('Bob', 'blue');
    server.players.push({ rsn: 'Gus', team: null });
    await reloadViaRemove(hook, 'Eve');

    const all = Object.values(result.current.draftItems).flat().sort();
    expect(all).toEqual(['Bob', 'Dora', 'Gus']);
    expect(result.current.draftItems['pool']).toEqual(['Gus']);
    expect(result.current.draftItems['green']).toEqual(['Dora']);
  });

  it('returns a captain that was cleared elsewhere to the pool', async () => {
    const server = installServer({
      teams: ['red', 'green'],
      players: [
        { rsn: 'Cap', team: 'red', captain: 'red' },
        { rsn: 'Dora', team: null },
        { rsn: 'Eve', team: null },
      ],
    });
    const hook = await mountDrafter();
    const { result } = hook;
    expect(result.current.draftItems['red']).toEqual(['Cap']);
    act(() => {
      result.current.setDraftItems((items) => ({ ...items, pool: ['Eve'], green: ['Dora'] }));
    });
    server.players[0] = { rsn: 'Cap', team: null, captain: null };

    await act(async () => {
      await result.current.setPlayerCaptain('Cap', null);
    });

    expect(result.current.draftItems['red']).toEqual([]);
    expect(result.current.draftItems['pool']).toContain('Cap');
    expect(result.current.draftItems['green']).toEqual(['Dora']);
  });

  it('still resets teams, with or without unsaved drags', async () => {
    const server = layout();
    server.setTeam('Bob', 'red');
    const hook = await mountDrafter();
    const { result } = hook;
    act(() => {
      result.current.setDraftItems((items) => ({ ...items, pool: ['Eve'], green: ['Dora'] }));
    });
    for (const p of server.players) server.setTeam(p.rsn, null);
    await act(async () => {
      await result.current.resetDraft();
    });
    expect(result.current.draftItems['pool']).toHaveLength(3);
    expect(result.current.draftIsDirty).toBe(false);
  });
});
