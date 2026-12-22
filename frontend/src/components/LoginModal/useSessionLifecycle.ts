import { useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearSessionMarker, markSessionActive } from '../../utils/authSession';
import { clearImpersonationTarget } from '../../utils/impersonation';
import type { LoginDialog } from './useLoginDialog';
import type { LoginData, User } from './loginModalTypes';
import { useAuthEvents } from './useAuthEvents';
import { useLogout } from './useLogout';
import { useSessionUser } from './useSessionUser';

interface SessionLifecycle {
  user: User | null;
  authReady: boolean;
  logout: () => void;
  /** Applies a successful POST /api/auth/login and returns to the page a session expiry interrupted. */
  completeLogin: (data: LoginData) => void;
  completeSession: (session: { user: User }) => void;
}

/** Who is signed in, and how that changes: rehydration, login, expiry, logout, cross-tab sync. */
export function useSessionLifecycle(dialog: LoginDialog): SessionLifecycle {
  const { dismiss, showExpired, clearExpired } = dialog;
  const navigate = useNavigate();
  const returnToRef = useRef<string | null>(null);
  const { user, setUser, authReady, rehydrateSession } = useSessionUser(clearExpired);
  const logout = useLogout(setUser);

  const onExpired = useCallback(
    (returnTo: string | null) => {
      clearSessionMarker();
      clearImpersonationTarget();
      setUser(null);
      returnToRef.current = returnTo;
      showExpired();
      void navigate('/');
    },
    [navigate, setUser, showExpired],
  );
  useAuthEvents({ rehydrateSession, setUser, onExpired });

  const completeLogin = useCallback(
    (data: LoginData) => {
      // The backend set the token as an httpOnly cookie (issue #53). This
      // marker is the cross-tab signal only, never the token itself.
      markSessionActive();
      setUser(data.user);
      dismiss();
      if (returnToRef.current) {
        void navigate(returnToRef.current);
        returnToRef.current = null;
      }
      window.dispatchEvent(new CustomEvent('auth:login', { detail: data }));
    },
    [dismiss, navigate, setUser],
  );

  const completeSession = useCallback(
    (session: { user: User }) => {
      markSessionActive();
      setUser(session.user);
      dismiss();
      window.dispatchEvent(new CustomEvent('auth:login', { detail: session }));
    },
    [dismiss, setUser],
  );

  return { user, authReady, logout, completeLogin, completeSession };
}
