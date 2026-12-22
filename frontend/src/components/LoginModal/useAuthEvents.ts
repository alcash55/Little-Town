import { useEffect } from 'react';
import { AUTH_SESSION_STORAGE_KEY } from '../../utils/authSession';
import { clearImpersonationTarget } from '../../utils/impersonation';
import type { User } from './loginModalTypes';

interface AuthEventHandlers {
  rehydrateSession: () => Promise<void>;
  setUser: (user: User | null) => void;
  onExpired: (returnTo: string | null) => void;
}

// Cross-tab account switch (prod incident). The token is an httpOnly cookie
// (issue #53) that the browser shares across every tab but never announces
// with a `storage` event. `authSession` (utils/authSession.ts) exists to keep
// firing that signal: every login/logout bumps it, and every open tab
// re-validates `user` against /me and drops any impersonation override, which
// is real-admin-gated and must not survive an account change.
function useStorageSync({ rehydrateSession, setUser }: AuthEventHandlers): void {
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key !== AUTH_SESSION_STORAGE_KEY) return;
      clearImpersonationTarget();
      if (e.newValue === null) {
        setUser(null);
        return;
      }
      void rehydrateSession();
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [rehydrateSession, setUser]);
}

// Token expiry events dispatched by fetchWithAuth (production only).
function useExpiryListener({ onExpired }: AuthEventHandlers): void {
  useEffect(() => {
    const handleExpired = (e: Event) => {
      if (import.meta.env.DEV) return;
      const detail: { returnTo?: string } | null = e instanceof CustomEvent ? e.detail : null;
      onExpired(detail?.returnTo ?? null);
    };
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, [onExpired]);
}

// A stale-role 403 dispatched by fetchWithAuth (#45). The session cookie is
// still valid, only the cached role is wrong, so this re-asks /me instead of
// logging the user out: a demoted admin loses their stale "admin" state the
// moment the backend disagrees with it, not on the next full page load.
function useRoleStaleListener({ rehydrateSession }: AuthEventHandlers): void {
  useEffect(() => {
    const handleRoleStale = () => {
      void rehydrateSession();
    };
    window.addEventListener('auth:role-stale', handleRoleStale);
    return () => window.removeEventListener('auth:role-stale', handleRoleStale);
  }, [rehydrateSession]);
}

export function useAuthEvents(handlers: AuthEventHandlers): void {
  useStorageSync(handlers);
  useExpiryListener(handlers);
  useRoleStaleListener(handlers);
}
