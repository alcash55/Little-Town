import { useCallback, useState } from 'react';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { getApiOrigin } from '../../../../utils/getApiOrigin';

const BASE_URL = `${getApiOrigin()}/api/admin`;

// TEAM-BRIEF.md Track A item 2 (frozen contract): GET /api/admin/users ->
// bare `{ users: [{ id, label, role }] }`. `label` is Track A's call for
// "whatever best identifies a user in a dropdown" (rsn/username/email),
// documented in their report. This UI just displays it verbatim.
export interface AdminUserOption {
  id: string;
  label: string;
  role: 'user' | 'admin' | 'moderator';
}

interface AdminUserOptions {
  users: AdminUserOption[] | null;
  loading: boolean;
  error: string | null;
  load: () => Promise<void>;
}

function describeFailure(status: number): string {
  return status === 404
    ? 'Not available yet, the admin/users endpoint isn’t deployed.'
    : `Failed to load users (${status}).`;
}

export function useAdminUserOptions(): AdminUserOptions {
  const [users, setUsers] = useState<AdminUserOption[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWithAuth(`${BASE_URL}/users`);
      if (!res.ok) {
        setError(describeFailure(res.status));
        setUsers([]);
        return;
      }
      const json: { users?: AdminUserOption[] } = await res.json();
      const list = Array.isArray(json.users) ? json.users : [];
      // The backend also refuses to let an admin impersonate another admin
      // (TEAM-BRIEF.md Track A item 2), so the picker filters them out too
      // and never offers an option the server would reject.
      setUsers(list.filter((candidate) => candidate.role !== 'admin'));
    } catch {
      setError('Failed to load users.');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  return { users, loading, error, load };
}
