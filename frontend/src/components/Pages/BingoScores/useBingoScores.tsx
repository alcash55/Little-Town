import { useCallback, useEffect, useState } from 'react';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';
import { getApiOrigin } from '../../../utils/getApiOrigin';

const BASE_URL = `${getApiOrigin()}/api/bingo`;

// TEAM-BRIEF.md Track A item 3 (frozen contract): GET /api/bingo/team-xp-history
// -> bare `{ teams: [...] }`, authed at the same level as other bingo read
// endpoints (`protect`, no admin/moderator requirement). Sourced from
// bingo_player_hiscore_history, daily-bucketed, main accounts only for the
// headline series per Track A's report.
export interface TeamXpSeriesPoint {
  date: string; // ISO-8601
  totalXpGained: number;
}

export interface TeamXpHistory {
  teamId: string;
  teamName: string;
  series: TeamXpSeriesPoint[];
}

export interface UseBingoScoresResult {
  teams: TeamXpHistory[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

type ScoresResult = { kind: 'loaded'; teams: TeamXpHistory[] } | { kind: 'failed'; message: string };

/** Never rejects: failures come back as `failed` so callers apply state in one place. */
async function loadScores(): Promise<ScoresResult> {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/team-xp-history`);
    // 404 = "no active bingo found" (see backend/src/routes/bingo.ts), a real,
    // documented state rather than a failure, and one the empty state already
    // covers ("Once the bingo is active...").
    if (res.status === 404) return { kind: 'loaded', teams: [] };
    if (!res.ok) throw new Error(`Failed to load team XP history (${res.status}).`);
    const json: { teams?: TeamXpHistory[] } = await res.json();
    return { kind: 'loaded', teams: Array.isArray(json.teams) ? json.teams : [] };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load team XP history.';
    return { kind: 'failed', message };
  }
}

export function useBingoScores(): UseBingoScoresResult {
  const [teams, setTeams] = useState<TeamXpHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const applyResult = useCallback((result: ScoresResult) => {
    setTeams(result.kind === 'loaded' ? result.teams : []);
    setError(result.kind === 'failed' ? result.message : null);
    setLoading(false);
  }, []);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    applyResult(await loadScores());
  }, [applyResult]);

  // `loading` starts true, so the first load has no state to reset before it settles.
  useEffect(() => {
    let active = true;
    void loadScores().then((result) => {
      if (active) applyResult(result);
    });
    return () => {
      active = false;
    };
  }, [applyResult]);

  return { teams, loading, error, refetch };
}
