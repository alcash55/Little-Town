import { useCallback, useState } from 'react';
import { fetchAdminUsers } from './rsnClaimsApi';
import type { AdminUserOption } from './drafterTypes';

export interface AdminUsersState {
  adminUsers: AdminUserOption[] | null;
  loadingAdminUsers: boolean;
  adminUsersError: string | null;
  loadAdminUsers: () => Promise<void>;
}

/** Target-user picker options, fetched lazily by the caller. */
export function useAdminUsers(): AdminUsersState {
  const [adminUsers, setAdminUsers] = useState<AdminUserOption[] | null>(null);
  const [loadingAdminUsers, setLoadingAdminUsers] = useState(false);
  const [adminUsersError, setAdminUsersError] = useState<string | null>(null);

  const loadAdminUsers = useCallback(async (): Promise<void> => {
    setLoadingAdminUsers(true);
    setAdminUsersError(null);
    const outcome = await fetchAdminUsers();
    if (outcome.kind === 'loaded') {
      setAdminUsers(outcome.users);
    } else {
      setAdminUsersError(outcome.message);
      setAdminUsers([]);
    }
    setLoadingAdminUsers(false);
  }, []);

  return { adminUsers, loadingAdminUsers, adminUsersError, loadAdminUsers };
}
