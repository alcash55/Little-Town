import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { describeApiError } from '../../../../utils/apiError';
import { adminUrl, errorText } from './drafterApi';
import type { AdminUserOption, RsnClaimAdminRow } from './drafterTypes';

export type ClaimsOutcome =
  { kind: 'loaded'; claims: RsnClaimAdminRow[] } | { kind: 'failed'; message: string };

export type AdminUsersOutcome =
  { kind: 'loaded'; users: AdminUserOption[] } | { kind: 'failed'; message: string };

interface ClaimsBody {
  data?: RsnClaimAdminRow[] | null;
}

interface UsersBody {
  users?: AdminUserOption[];
}

/**
 * GET /api/admin/rsn-claims: every current RSN claim, system-wide (not scoped
 * to the active bingo). Rows are { userId, username, rsn, rsnNormalized,
 * claimedAt }.
 */
export async function fetchRsnClaims(): Promise<ClaimsOutcome> {
  try {
    const res = await fetchWithAuth(adminUrl('/rsn-claims'));
    if (!res.ok) {
      const { message } = await describeApiError(res, 'Failed to load RSN claims');
      return { kind: 'failed', message };
    }
    const json: ClaimsBody = await res.json();
    return { kind: 'loaded', claims: json.data ?? [] };
  } catch (error) {
    return { kind: 'failed', message: errorText(error) };
  }
}

/** GET /api/admin/users: the reassignment target picker (same contract as ImpersonationControl). */
export async function fetchAdminUsers(): Promise<AdminUsersOutcome> {
  try {
    const res = await fetchWithAuth(adminUrl('/users'));
    if (!res.ok) {
      const { message } = await describeApiError(res, 'Failed to load users');
      return { kind: 'failed', message };
    }
    const json: UsersBody = await res.json();
    return { kind: 'loaded', users: Array.isArray(json.users) ? json.users : [] };
  } catch (error) {
    return { kind: 'failed', message: errorText(error) };
  }
}

interface ClaimRequestOptions {
  rsnNormalized: string;
  init: RequestInit;
  fallback: string;
}

/**
 * Sends a DELETE or PATCH against one claim. Returns the error message, or
 * null on success. A 409 on PATCH carries a forwarded AppError whose message
 * already names the conflicting RSN; describeApiError handles both body shapes.
 */
export async function sendClaimRequest(options: ClaimRequestOptions): Promise<string | null> {
  try {
    const res = await fetchWithAuth(
      adminUrl(`/rsn-claims/${encodeURIComponent(options.rsnNormalized)}`),
      options.init,
    );
    if (res.ok) return null;
    const { message } = await describeApiError(res, options.fallback);
    return message;
  } catch (error) {
    return errorText(error);
  }
}
