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

/** Posts one recovery step and resolves to the state the server reports. */
export async function callRecovery(
  action: RecoveryAction,
  body: JsonValue,
): Promise<RecoveryState> {
  const response = await fetch(`${endpoint}/${action}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result: JsonValue = await response.json();
  if (response.status === 429) {
    throw new Error('Too many recovery attempts. Try again in 15 minutes.');
  }
  const state = readServerState(result);
  if (state) return state;
  if (!response.ok) throw new Error('Recovery is unavailable. Check your input and try again.');
  if (action === 'request') return 'confirmation';
  throw new Error('Recovery is unavailable. Try again.');
}
