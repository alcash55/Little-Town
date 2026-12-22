import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { adminUrl, messageOf } from './overviewFetch';

async function failureMessage(res: Response): Promise<string> {
  const body: { error?: string } = await res.json();
  return body.error ?? res.statusText;
}

/** Resolves to an error message, or null when the request succeeded. */
export async function requestActivation(): Promise<string | null> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/activate'), { method: 'POST' });
    return res.ok ? null : await failureMessage(res);
  } catch (error) {
    return messageOf(error, 'Failed to start bingo.');
  }
}

/** Resolves to an error message, or null when the request succeeded. */
export async function requestEnd(bingoId: string): Promise<string | null> {
  try {
    const res = await fetchWithAuth(adminUrl(`/bingo/${bingoId}`), {
      method: 'PUT',
      body: JSON.stringify({ endDate: new Date().toISOString(), status: 'complete' }),
    });
    return res.ok ? null : await failureMessage(res);
  } catch (error) {
    return messageOf(error, 'Failed to end bingo.');
  }
}

/** Resolves to the message to show the admin, success or failure. */
export async function requestStatsRefresh(): Promise<string> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/players/refresh/snapshots'), {
      method: 'POST',
    });
    const json: { error?: string; message?: string } = await res.json();
    if (!res.ok) return `Failed to refresh: ${json.error ?? res.statusText}`;
    return json.message ?? 'Stats refreshed.';
  } catch (error) {
    return `Failed to refresh: ${messageOf(error, 'Unknown error')}`;
  }
}
