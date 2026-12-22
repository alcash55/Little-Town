import { useCallback } from 'react';
import { clearSessionMarker } from '../../utils/authSession';
import { clearImpersonationTarget } from '../../utils/impersonation';
import { getApiOrigin } from '../../utils/getApiOrigin';
import type { User } from './loginModalTypes';

// The token is an httpOnly cookie (issue #53), so this tab can't drop it
// itself and has to ask the backend to clear it. Best-effort: local state has
// already flipped by the time this resolves, and a failed request just leaves
// a cookie that still expires on its own JWT_EXPIRES_IN schedule.
async function requestLogout(): Promise<boolean> {
  try {
    await fetch(`${getApiOrigin()}/api/auth/logout`, { method: 'POST', credentials: 'include' });
    return true;
  } catch (error) {
    console.warn('logout: could not clear the session cookie', { error });
    return false;
  }
}

export function useLogout(setUser: (user: User | null) => void): () => void {
  return useCallback(() => {
    // The override survives a refresh but never a logout. Clear it before the
    // auth state flips so no further request can go out carrying a stale
    // X-Impersonate-User-Id.
    clearImpersonationTarget();
    clearSessionMarker();
    setUser(null);
    void requestLogout();

    // Trigger global auth state update
    window.dispatchEvent(new CustomEvent('auth:logout'));
  }, [setUser]);
}
