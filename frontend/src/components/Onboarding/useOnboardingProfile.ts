import { useEffect, useState } from 'react';
import { fetchWithAuth } from '../../utils/fetchWithAuth';
import { getApiOrigin } from '../../utils/getApiOrigin';
import type { JsonValue } from '../../utils/JsonValue';

const BASE_URL = `${getApiOrigin()}/api/bingo`;

export type OnboardingProfile = {
  loading: boolean;
  error: string | null;
  teamId: string | null;
  teamName: string | null;
  /**
   * RSNs registered on the viewer's team for the active bingo (or just their
   * own row, pre-team-assignment). `GET /api/bingo/my-team-data` has no
   * "is this row mine" flag — it's built for team dashboards, not per-user
   * identity — so when more than one player is present we can't say which
   * one is "you". RsnStep is written to be honest about that rather than
   * guessing (see its comment).
   */
  rsns: string[];
  /** True once the fetch has settled (success, no-active-bingo, or error) — lets steps distinguish "still loading" from "loaded, nothing to show". */
  settled: boolean;
};

const INITIAL: OnboardingProfile = {
  loading: true,
  error: null,
  teamId: null,
  teamName: null,
  rsns: [],
  settled: false,
};

type FetchResult =
  { kind: 'loaded'; profile: OnboardingProfile } | { kind: 'failed'; message: string };

const NO_ACTIVE_BINGO: OnboardingProfile = {
  loading: false,
  error: null,
  teamId: null,
  teamName: null,
  rsns: [],
  settled: true,
};

function readField(value: JsonValue | undefined, key: string): JsonValue | undefined {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined;
  return value[key];
}

function readRsns(players: JsonValue | undefined): string[] {
  if (!Array.isArray(players)) return [];
  const rsns: string[] = [];
  for (const player of players) {
    const rsn = readField(player, 'rsn');
    if (typeof rsn === 'string') rsns.push(rsn);
  }
  return rsns;
}

function parseProfile(json: JsonValue): OnboardingProfile {
  const data = readField(json, 'data');
  const teamId = readField(data, 'teamId');
  const teamName = readField(data, 'teamName');
  const hasTeam = typeof teamId === 'string' && teamId !== '';
  return {
    loading: false,
    error: null,
    teamId: typeof teamId === 'string' ? teamId : null,
    teamName: hasTeam && typeof teamName === 'string' ? teamName : null,
    rsns: readRsns(readField(data, 'players')),
    settled: true,
  };
}

async function readErrorMessage(res: Response): Promise<string> {
  const json: JsonValue = await res.json().catch(() => ({}));
  const message = readField(json, 'error');
  return typeof message === 'string' ? message : res.statusText;
}

/**
 * Never rejects: a network or HTTP failure comes back as `failed` so the
 * caller has one place to apply state.
 */
async function fetchOnboardingProfile(): Promise<FetchResult> {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/my-team-data`);
    // No active bingo is a normal state pre-season, not an error the
    // wizard should alarm the user with.
    if (res.status === 404) return { kind: 'loaded', profile: NO_ACTIVE_BINGO };
    if (!res.ok) return { kind: 'failed', message: await readErrorMessage(res) };
    const json: JsonValue = await res.json();
    return { kind: 'loaded', profile: parseProfile(json) };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load your profile.';
    return { kind: 'failed', message };
  }
}

function applyResult(result: FetchResult): (prev: OnboardingProfile) => OnboardingProfile {
  if (result.kind === 'loaded') return () => result.profile;
  return (prev) => ({ ...prev, loading: false, settled: true, error: result.message });
}

interface SettledProfile {
  /** The `linkedRsn` the fetch was started for, so a change shows as loading again. */
  fetchedFor: string | null;
  profile: OnboardingProfile;
}

/**
 * Fetches the real `/api/bingo/my-team-data` endpoint (not mocked, it
 * already exists and is used by TeamData.tsx) for the RSN/Team onboarding
 * steps. Only fetches while `enabled` (the wizard is open).
 *
 * `loading` is derived from whether the stored result matches the current
 * `linkedRsn`, so the effect only sets state once the response arrives.
 */
export function useOnboardingProfile(
  enabled: boolean,
  linkedRsn: string | null = null,
): OnboardingProfile {
  const [settled, setSettled] = useState<SettledProfile>({ fetchedFor: null, profile: INITIAL });

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void fetchOnboardingProfile().then((result) => {
      if (cancelled) return;
      setSettled((prev) => ({
        fetchedFor: linkedRsn ?? '',
        profile: applyResult(result)(prev.profile),
      }));
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, linkedRsn]);

  const stale = enabled && settled.fetchedFor !== (linkedRsn ?? '');
  return stale ? { ...settled.profile, loading: true, error: null } : settled.profile;
}
