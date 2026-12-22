import { fetchWithAuth } from '../../utils/fetchWithAuth';
import { getApiOrigin } from '../../utils/getApiOrigin';
import type { JsonValue } from '../../utils/JsonValue';

const ONBOARDING_BASE_URL = `${getApiOrigin()}/api/onboarding`;

export interface RsnClaimResponse {
  httpStatus: number;
  code: string | undefined;
  /** Canonical RSN form the server saved, when it returned one. */
  rsn: string | undefined;
  alreadyTracked: boolean;
}

function readString(body: JsonValue, key: string): string | undefined {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return undefined;
  const value = body[key];
  return typeof value === 'string' ? value : undefined;
}

function readAlreadyTracked(body: JsonValue): boolean {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return false;
  return body.alreadyTracked === true;
}

/** Posts the RSN claim. Resolves to null when the request itself fails (network error). */
export async function requestRsnClaim(rsn: string): Promise<RsnClaimResponse | null> {
  try {
    const res = await fetchWithAuth(`${ONBOARDING_BASE_URL}/rsn`, {
      method: 'POST',
      body: JSON.stringify({ rsn }),
    });
    const body: JsonValue = await res.json().catch(() => ({}));
    return {
      httpStatus: res.status,
      code: readString(body, 'code'),
      rsn: readString(body, 'rsn'),
      alreadyTracked: readAlreadyTracked(body),
    };
  } catch {
    return null;
  }
}
