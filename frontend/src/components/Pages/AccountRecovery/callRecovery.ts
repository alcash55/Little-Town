import { getApiOrigin } from '../../../utils/getApiOrigin';
import type { JsonValue } from '../../../utils/JsonValue';
import type { RecoveryAction, RecoveryState } from './recoveryTypes';

const endpoint = `${getApiOrigin()}/api/auth/recovery`;

type ServerState = Extract<RecoveryState, 'ready' | 'expired' | 'used' | 'invalid' | 'complete'>;

function readField(value: JsonValue | undefined, key: string): JsonValue | undefined {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined;
  return value[key];
}

function readServerState(result: JsonValue): ServerState | null {
  const state = readField(readField(result, 'data'), 'state');
  if (
    state === 'ready' ||
    state === 'expired' ||
    state === 'used' ||
    state === 'invalid' ||
    state === 'complete'
  ) {
    return state;
  }
  return null;
}

const RATE_LIMIT_MESSAGE = 'Too many recovery attempts. Try again in 15 minutes.';

/** The limiter answered 429. Callers show this message as written. */
export class RecoveryRateLimitError extends Error {
  constructor() {
    super(RATE_LIMIT_MESSAGE);
    this.name = 'RecoveryRateLimitError';
  }
}

/**
 * Posts one recovery step and resolves to the state the server reports.
 * Every failure carries a message written for members: browsers word network
 * and JSON parse failures differently ("Failed to fetch", "Load failed"), and
 * a proxy can answer with HTML, so those raw messages never reach the page.
 */
export async function callRecovery(
  action: RecoveryAction,
  body: JsonValue,
): Promise<RecoveryState> {
  let response: Response;
  try {
    response = await fetch(`${endpoint}/${action}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  if (response.status === 429) throw new RecoveryRateLimitError();
  let result: JsonValue;
  try {
    result = await response.json();
  } catch {
    throw new Error('Recovery is unavailable. Try again.');
  }
  const state = readServerState(result);
  if (state) return state;
  if (!response.ok) throw new Error('Recovery is unavailable. Check your input and try again.');
  if (action === 'request') return 'confirmation';
  throw new Error('Recovery is unavailable. Try again.');
}
