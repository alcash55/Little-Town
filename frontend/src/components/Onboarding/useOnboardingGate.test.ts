import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useOnboardingGate } from './useOnboardingGate';
import type { User } from '../LoginModal/useLoginModal';

vi.mock('../../utils/fetchWithAuth', () => ({
  fetchWithAuth: async () => new Response(JSON.stringify({ success: true, data: { rsn: null } })),
}));

const USER: User = {
  id: 'user-1',
  username: 'player',
  role: 'user',
  createdAt: '',
  updatedAt: '',
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useOnboardingGate — storage that refuses writes', () => {
  it('still closes the wizard when the finished record cannot be saved', async () => {
    // Quota exceeded or a storage-blocked browser: the first-run wizard is not
    // dismissable, so a throw here would leave the user stuck behind it.
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    });
    const { result } = renderHook(() =>
      useOnboardingGate({ user: USER, authReady: true, isAdminRoute: false }),
    );
    await waitFor(() => expect(result.current.openReason).toBe('auto'));

    act(() => {
      result.current.finish('completed');
    });

    expect(result.current.openReason).toBeNull();
  });
});
