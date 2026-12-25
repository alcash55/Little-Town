import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from '@testing-library/react';
import { installServer, mountDrafter, type FakeServer } from './drafterTestServer';

vi.mock('../../../../utils/fetchWithAuth', () => ({ fetchWithAuth: vi.fn() }));

import { fetchWithAuth } from '../../../../utils/fetchWithAuth';

beforeEach(() => {
  vi.mocked(fetchWithAuth).mockReset();
});

describe('submitting the draft', () => {
  const twoPlayers = () =>
    installServer({
      teams: ['red', 'green'],
      players: [
        { rsn: 'Bob', team: null },
        { rsn: 'Dora', team: null },
      ],
    });

  it('names the players that failed and keeps their changes unsaved for a retry', async () => {
    const server = twoPlayers();
    server.draftFailures = ['Dora'];
    const { result } = await mountDrafter();
    act(() => result.current.setDraftItems({ pool: [], red: ['Bob'], green: ['Dora'] }));

    await act(async () => {
      await result.current.submitDraft();
    });

    expect(result.current.submitSuccess).toBe(false);
    expect(result.current.submitError).toMatch(/Dora/);
    expect(result.current.submitError).not.toMatch(/Bob/);
    expect(result.current.draftItems['green']).toEqual(['Dora']);
    expect(result.current.draftIsDirty).toBe(true);

    server.draftFailures = [];
    await act(async () => {
      await result.current.submitDraft();
    });
    expect(server.posted).toContainEqual({ rsn: 'Dora', teamId: 'green' });
    expect(result.current.submitSuccess).toBe(true);
    expect(result.current.draftIsDirty).toBe(false);
  });

  it('shows why a stale page was rejected and puts the new captain on their team', async () => {
    const server = twoPlayers();
    const { result } = await mountDrafter();
    act(() => result.current.setDraftItems({ pool: [], red: ['Bob'], green: ['Dora'] }));
    server.players = [
      { rsn: 'Bob', team: 'green', captain: 'green' },
      { rsn: 'Dora', team: null },
    ];

    await act(async () => {
      await result.current.submitDraft();
    });

    expect(result.current.submitError).toBe(
      'Nothing was saved because this draft takes a captain off their team: Bob. Check the board and submit again.',
    );
    expect(result.current.submitSuccess).toBe(false);
    expect(result.current.draftItems).toEqual({ pool: [], red: [], green: ['Bob', 'Dora'] });
  });

  it('names a team deleted elsewhere, frees its players and lets the rest be submitted', async () => {
    const server = installServer({
      teams: ['Red', 'Green', 'Blue'],
      players: [
        { rsn: 'Bob', team: 'Red' },
        { rsn: 'Cy', team: 'Red' },
        { rsn: 'Dora', team: null },
      ],
    });
    const { result } = await mountDrafter();
    act(() =>
      result.current.setDraftItems({ pool: [], Red: [], Blue: ['Bob'], Green: ['Cy', 'Dora'] }),
    );
    server.teams = ['Red', 'Blue'];

    await act(async () => {
      await result.current.submitDraft();
    });
    expect(result.current.submitError).toBe(
      'Nothing was saved because this team no longer exists: Green. ' +
        'Moved back to their saved team or the pool: Cy, Dora. Check their teams before you submit.',
    );
    expect(result.current.teams.map((t) => t.id)).toEqual(['Red', 'Blue']);
    expect(result.current.draftItems).toEqual({ pool: ['Dora'], Red: ['Cy'], Blue: ['Bob'] });

    act(() => result.current.setDraftItems({ pool: [], Red: ['Cy', 'Dora'], Blue: ['Bob'] }));
    await act(async () => {
      await result.current.submitDraft();
    });
    expect(result.current.submitError).toBeNull();
    expect(server.posted).toContainEqual({ rsn: 'Bob', teamId: 'Blue' });
    expect(result.current.submitSuccess).toBe(true);
  });
});

describe('what a partly failed submit says', () => {
  const submitWith = async (options: {
    failures: string[];
    beforePost?: (server: FakeServer) => void;
  }) => {
    const server = installServer({
      teams: ['red', 'green'],
      players: [
        { rsn: 'Bob', team: 'red' },
        { rsn: 'Dora', team: null },
      ],
    });
    server.draftFailures = options.failures;
    const { result } = await mountDrafter();
    act(() => result.current.setDraftItems({ pool: [], red: ['Bob'], green: ['Dora'] }));
    options.beforePost?.(server);
    await act(async () => {
      await result.current.submitDraft();
    });
    return result.current;
  };

  it('offers a retry for a player whose move is still unsaved', async () => {
    const state = await submitWith({ failures: ['Dora'] });
    expect(state.submitError).toBe(
      'Could not save the team for Dora. Everyone else was saved. Still unsaved: Dora. Submit again to retry.',
    );
    expect(state.submitTeamsDisabled).toBe(false);
  });

  it('does not claim anyone was saved when every player failed', async () => {
    const state = await submitWith({ failures: ['Bob', 'Dora'] });
    expect(state.submitError).toBe(
      'Could not save the team for Bob, Dora. Nothing was saved. Already on the team shown: Bob. Still unsaved: Dora. Submit again to retry.',
    );
  });

  it('does not offer a retry for a player who was removed', async () => {
    const state = await submitWith({
      failures: ['Dora'],
      beforePost: (server) => {
        server.players = server.players.filter((p) => p.rsn !== 'Dora');
      },
    });
    expect(state.submitError).toBe(
      'Could not save the team for Dora. Everyone else was saved. No longer on the roster: Dora.',
    );
  });

  it('does not offer a retry for a player who never moved', async () => {
    const state = await submitWith({ failures: ['Bob'] });
    expect(state.submitError).toBe(
      'Could not save the team for Bob. Everyone else was saved. Already on the team shown: Bob.',
    );
    expect(state.submitTeamsDisabled).toBe(true);
  });

  it('asks for an empty pool first when a new player arrived meanwhile', async () => {
    const state = await submitWith({
      failures: ['Dora'],
      beforePost: (server) => server.players.push({ rsn: 'Gus', team: null }),
    });
    expect(state.submitError).toMatch(/Still unsaved: Dora\. Empty the pool, then submit again\.$/);
    expect(state.submitTeamsDisabled).toBe(true);
  });
});
