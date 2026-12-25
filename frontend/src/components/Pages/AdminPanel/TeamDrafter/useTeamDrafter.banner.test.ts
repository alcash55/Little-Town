import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from '@testing-library/react';
import { installServer, mountDrafter } from './drafterTestServer';

vi.mock('../../../../utils/fetchWithAuth', () => ({ fetchWithAuth: vi.fn() }));

import { fetchWithAuth } from '../../../../utils/fetchWithAuth';

beforeEach(() => {
  vi.mocked(fetchWithAuth).mockReset();
});

describe('saved banner', () => {
  const twoPlayers = () =>
    installServer({
      teams: ['red', 'green'],
      players: [
        { rsn: 'Bob', team: null },
        { rsn: 'Dora', team: null },
      ],
    });

  it('hides the saved banner on the next edit', async () => {
    twoPlayers();
    const { result } = await mountDrafter();
    act(() => result.current.setDraftItems({ pool: ['Dora'], red: ['Bob'], green: [] }));
    await act(async () => {
      await result.current.submitDraft();
    });
    expect(result.current.submitSuccess).toBe(true);

    act(() => result.current.setDraftItems({ pool: [], red: ['Bob'], green: ['Dora'] }));

    expect(result.current.submitSuccess).toBe(false);
  });
});
