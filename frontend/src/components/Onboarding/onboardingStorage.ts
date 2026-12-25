import type { OnboardingStatus } from './OnboardingStatus';
import type { JsonValue } from '../../utils/JsonValue';

const STORAGE_PREFIX = 'onboarding:v1:';

export interface OnboardingRecord {
  status: OnboardingStatus;
  at: string;
}

export function onboardingKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

function parseStatus(value: JsonValue | undefined): OnboardingStatus | null {
  if (value === 'completed' || value === 'skipped') return value;
  return null;
}

function parseRecord(parsed: JsonValue): OnboardingRecord | null {
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const status = parseStatus(parsed.status);
  if (!status) return null;
  const at = parsed.at;
  return { status, at: typeof at === 'string' ? at : '' };
}

export function readRecord(key: string): OnboardingRecord | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed: JsonValue = JSON.parse(raw);
    return parseRecord(parsed);
  } catch {
    return null;
  }
}

/** Returns false when the browser refused the write. */
export function writeRecord(key: string, status: OnboardingStatus): boolean {
  const record: OnboardingRecord = { status, at: new Date().toISOString() };
  try {
    localStorage.setItem(key, JSON.stringify(record));
    return true;
  } catch {
    // Quota or blocked storage. The first-run wizard cannot be dismissed, so
    // a throw here would trap the user behind it; they just see it again on
    // the next visit, the same as readRecord treating a broken store as empty.
    return false;
  }
}
