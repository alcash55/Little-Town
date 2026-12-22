import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { getApiOrigin } from '../../../../utils/getApiOrigin';

const HTTP_FORBIDDEN = 403;
const HTTP_TOO_MANY_REQUESTS = 429;

function failureMessage(status: number): string {
  switch (status) {
    case HTTP_FORBIDDEN:
      return 'Sign in as a real admin to issue recovery links.';
    case HTTP_TOO_MANY_REQUESTS:
      return 'Too many links. Try again in 15 minutes.';
    default:
      return 'Could not issue a link. Check the username. Accounts with email must use email recovery.';
  }
}

interface RecoveryBody {
  data?: { url?: unknown } | null;
}

/** Asks the backend for a single-use recovery link and returns its URL. */
export async function requestRecoveryLink(username: string, confirmed: boolean): Promise<string> {
  const response = await fetchWithAuth(`${getApiOrigin()}/api/admin/users/recovery`, {
    method: 'POST',
    body: JSON.stringify({ username, confirm: confirmed }),
  });
  const result: RecoveryBody | null = await response.json();
  if (!response.ok) throw new Error(failureMessage(response.status));
  const url = result?.data?.url;
  if (typeof url !== 'string') throw new Error('Unexpected response.');
  return url;
}
