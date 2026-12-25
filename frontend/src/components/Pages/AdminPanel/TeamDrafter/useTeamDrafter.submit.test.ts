import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from '@testing-library/react';
import { installServer, mountDrafter } from './drafterTestServer';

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
});
