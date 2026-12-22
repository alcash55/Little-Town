import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Recheck the denied route after a role change, including clearing an
 * impersonation override. The copy follows the current session, since the
 * redirect's reason can outlive a cross-tab account switch.
 *
 * Nothing runs before `ready`, so a role that changed while the session was
 * loading counts as a change once it settles.
 */
interface RecheckOptions {
  ready: boolean;
  returnPath: string | null;
  role: string | null;
}

export function useRecheckOnRoleChange({ ready, returnPath, role }: RecheckOptions): void {
  const navigate = useNavigate();
  const previousRoleRef = useRef(role);
  useEffect(() => {
    if (!ready) return;
    const roleChanged = previousRoleRef.current !== role;
    previousRoleRef.current = role;
    if (roleChanged && returnPath) {
      void navigate(returnPath, { replace: true });
    }
  }, [ready, returnPath, role, navigate]);
}
