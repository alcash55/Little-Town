import { useCallback, useEffect, useState } from 'react';
import { clearSessionMarker, hasSessionMarker } from '../../utils/authSession';
import { getApiOrigin } from '../../utils/getApiOrigin';
import type { User } from './loginModalTypes';

interface SessionUser {
  user: User | null;
  setUser: (user: User | null) => void;
  authReady: boolean;
  rehydrateSession: () => Promise<void>;
}

interface MeResponse {
  data?: User | null;
}

type SessionCheck =
  { outcome: 'answered'; user: User | null } | { outcome: 'rejected' } | { outcome: 'unreachable' };

async function checkSession(): Promise<SessionCheck> {
  try {
    const res = await fetch(`${getApiOrigin()}/api/auth/me`, { credentials: 'include' });
    if (!res.ok) return { outcome: 'rejected' };
    const body: MeResponse | null = await res.json();
    return { outcome: 'answered', user: body?.data ?? null };
  } catch {
    return { outcome: 'unreachable' };
  }
}

/**
 * The signed-in user, validated against GET /api/auth/me. The backend's /me
 * response is the single source of truth for "who am I", instead of a
 * token's embedded claims or a previous render's state. The token itself is
 * an httpOnly cookie (issue #53): unreadable here, sent by the browser via
 * `credentials: 'include'`, so a call either succeeds or 401s.
 */
export function useSessionUser(clearExpired: (expired: boolean) => void): SessionUser {
  const [user, setUser] = useState<User | null>(null);
  // Gated on the local "did we last think we were logged in" marker rather than
  // always firing: an anonymous visitor shouldn't pay for a network round trip
  // just to be told "no session" on every page load.
  const [needsRehydrate] = useState(() => hasSessionMarker());
  const [authReady, setAuthReady] = useState(!needsRehydrate);

  const applyCheck = useCallback(
    (check: SessionCheck) => {
      if (check.outcome === 'answered') {
        setUser(check.user);
        return;
      }
      // No/invalid/expired cookie: clean up silently (no expiry modal on boot).
      clearSessionMarker();
      if (check.outcome === 'rejected') clearExpired(false);
      setUser(null);
    },
    [clearExpired],
  );

  const rehydrateSession = useCallback(() => checkSession().then(applyCheck), [applyCheck]);

  useEffect(() => {
    if (!needsRehydrate) return;
    void rehydrateSession().finally(() => setAuthReady(true));
  }, [needsRehydrate, rehydrateSession]);

  return { user, setUser, authReady, rehydrateSession };
}
