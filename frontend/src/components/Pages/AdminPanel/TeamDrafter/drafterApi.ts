import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { getApiOrigin } from '../../../../utils/getApiOrigin';

export function adminUrl(path: string): string {
  return `${getApiOrigin()}/api/admin${path}`;
}

/** Message for a caught value: an Error's own message, else its string form. */
export function errorText(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

interface ErrorBody {
  error?: string;
}

/** Best-effort `{ error }` from a failed response, falling back to the status text. */
export async function responseErrorMessage(res: Response): Promise<string> {
  const body: ErrorBody = await res.json().catch(() => ({}));
  return body.error ?? res.statusText;
}

/** Sends a request and returns the failure (non-2xx or thrown), or null on success. */
export async function requestFailure(url: string, init: RequestInit): Promise<Error | null> {
  try {
    const res = await fetchWithAuth(url, init);
    return res.ok ? null : new Error(`${res.status} ${res.statusText}`);
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
}
