import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { installServer } from './drafterTestServer';
import { useTeamDrafter } from './useTeamDrafter';
import { useDrafterDnd } from './useDrafterDnd';

vi.mock('../../../../utils/fetchWithAuth', () => ({ fetchWithAuth: vi.fn() }));

import { fetchWithAuth } from '../../../../utils/fetchWithAuth';

beforeEach(() => {
  vi.mocked(fetchWithAuth).mockReset();
});

async function mountWithDnd() {
  const hook = renderHook(() => {
    const drafter = useTeamDrafter();
    const dnd = useDrafterDnd(drafter);
    return { drafter, dnd };
  });
  await waitFor(() => expect(hook.result.current.drafter.players.length).toBeGreaterThan(0));
  return hook;
}

describe('cancelling a drag with Escape', () => {
  const layout = () =>
    installServer({
      teams: ['red', 'green', 'blue'],
      players: [
        { rsn: 'Bob', team: 'red' },
        { rsn: 'Dora', team: null },
        { rsn: 'Eve', team: null },
      ],
    });

  it('shows the reloaded roster, not the layout from before the reload', async () => {
    const server = layout();
    const { result } = await mountWithDnd();
    act(() => result.current.dnd.onDragStart({ active: { id: 'Dora' } }));
    // The live preview moves the dragged player over a team.
    act(() => {
      result.current.drafter.setDraftItems((items) => ({
        ...items,
        pool: ['Eve'],
        green: ['Dora'],
      }));
    });

    server.setTeam('Bob', 'blue');
    await act(async () => {
      await result.current.drafter.reloadPlayers();
    });
    act(() => result.current.dnd.onDragCancel());

    const { draftItems } = result.current.drafter;
    expect(draftItems['blue']).toEqual(['Bob']);
    expect(draftItems['red']).toEqual([]);
    expect(draftItems['green']).toEqual([]);
    expect(draftItems['pool']).toContain('Dora');
  });

  it('keeps an earlier unsaved drag across a mid-drag reload', async () => {
    const server = layout();
    const { result } = await mountWithDnd();
    act(() => {
      result.current.drafter.setDraftItems((items) => ({
        ...items,
        pool: ['Dora'],
        green: ['Eve'],
      }));
    });
    act(() => result.current.dnd.onDragStart({ active: { id: 'Dora' } }));
    act(() => {
      result.current.drafter.setDraftItems((items) => ({ ...items, pool: [], blue: ['Dora'] }));
    });

    server.setTeam('Bob', 'blue');
    await act(async () => {
      await result.current.drafter.reloadPlayers();
    });
    act(() => result.current.dnd.onDragCancel());

    const { draftItems } = result.current.drafter;
    expect(draftItems['green']).toEqual(['Eve']);
    expect(draftItems['pool']).toEqual(['Dora']);
    expect(draftItems['blue']).toEqual(['Bob']);
  });

  it("follows another admin's move of the dragged player that arrived mid-drag", async () => {
    const server = layout();
    const { result } = await mountWithDnd();
    act(() => result.current.dnd.onDragStart({ active: { id: 'Bob' } }));
    act(() => {
      result.current.drafter.setDraftItems((items) => ({ ...items, red: [], green: ['Bob'] }));
    });
    server.setTeam('Bob', 'blue');
    await act(async () => {
      await result.current.drafter.reloadPlayers();
    });
    act(() => result.current.dnd.onDragCancel());

    expect(result.current.drafter.draftItems['blue']).toEqual(['Bob']);
    expect(result.current.drafter.draftIsDirty).toBe(false);
  });

  it('returns a player with an earlier unsaved move to that move after a mid-drag reload', async () => {
    const server = layout();
    const { result } = await mountWithDnd();
    act(() => {
      result.current.drafter.setDraftItems((items) => ({ ...items, red: [], green: ['Bob'] }));
    });
    act(() => result.current.dnd.onDragStart({ active: { id: 'Bob' } }));
    act(() => {
      result.current.drafter.setDraftItems((items) => ({
        ...items,
        green: [],
        pool: ['Bob', 'Dora', 'Eve'],
      }));
    });
    server.setTeam('Bob', 'blue');
    await act(async () => {
      await result.current.drafter.reloadPlayers();
    });
    act(() => result.current.dnd.onDragCancel());

    expect(result.current.drafter.draftItems['green']).toEqual(['Bob']);
  });

  it('restores the dragged player when nothing was reloaded', async () => {
    layout();
    const { result } = await mountWithDnd();
    act(() => result.current.dnd.onDragStart({ active: { id: 'Bob' } }));
    act(() => {
      result.current.drafter.setDraftItems((items) => ({ ...items, red: [], green: ['Bob'] }));
    });
    act(() => result.current.dnd.onDragCancel());
    expect(result.current.drafter.draftItems['red']).toEqual(['Bob']);
    expect(result.current.drafter.draftItems['green']).toEqual([]);
  });
});

describe('a player made captain while being dragged', () => {
  const preview = (over: string) => ({ active: { id: 'Bob' }, over: { id: over } });

  /** Bob is dragged off red, then a reload says he now captains blue. */
  async function dragThenPromote(earlierMove?: string) {
    const server = installServer({
      teams: ['red', 'green', 'blue'],
      players: [
        { rsn: 'Bob', team: 'red' },
        { rsn: 'Dora', team: 'red' },
      ],
    });
    const { result } = await mountWithDnd();
    if (earlierMove) {
      act(() =>
        result.current.drafter.setDraftItems((items) => ({
          ...items,
          red: ['Dora'],
          [earlierMove]: ['Bob'],
        })),
      );
    }
    act(() => result.current.dnd.onDragStart({ active: { id: 'Bob' } }));
    act(() => result.current.dnd.onDragOver(preview('pool')));
    server.players = [
      { rsn: 'Bob', team: 'blue', captain: 'blue' },
      { rsn: 'Dora', team: 'red' },
    ];
    await act(async () => {
      await result.current.drafter.reloadPlayers();
    });
    return result;
  }

  it('stays on the team they captain when the drag moves over another team', async () => {
    const result = await dragThenPromote();
    act(() => result.current.dnd.onDragOver(preview('green')));
    expect(result.current.drafter.draftItems['blue']).toEqual(['Bob']);
    expect(result.current.drafter.draftItems['green']).toEqual([]);
  });

  it('stays on the team they captain when dropped on another team', async () => {
    const result = await dragThenPromote();
    act(() => result.current.dnd.onDragEnd(preview('green')));
    expect(result.current.drafter.draftItems['blue']).toEqual(['Bob']);
    expect(result.current.drafter.draftItems['green']).toEqual([]);
    expect(result.current.dnd.activeId).toBeNull();
  });

  it('goes to the team they captain on Escape, not to an earlier unsaved move', async () => {
    const result = await dragThenPromote('green');
    act(() => result.current.dnd.onDragCancel());
    expect(result.current.drafter.draftItems['blue']).toEqual(['Bob']);
    expect(result.current.drafter.draftItems['green']).toEqual([]);
  });
});
