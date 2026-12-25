import { useCallback, useEffect, useState } from 'react';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { describeApiError } from '../../../../utils/apiError';
import { getApiOrigin } from '../../../../utils/getApiOrigin';

const adminUrl = (): string => `${getApiOrigin()}/api/admin`;

export type MaintenanceJobId =
  | 'static-data-refresh'
  | 'player-snapshot-refresh'
  | 'retake-start-snapshots';

/**
 * One background job the admin can manually re-run.
 *
 * `path` is appended to the admin API URL. A `:bingoId` segment in `path` is
 * substituted with the active bingo's id at run time (see `requiresActiveBingo`
 * below) — mirrors how BingoOverview/BingoDetails resolve "the current bingo"
 * via GET /api/admin/bingo/details.
 */
export type MaintenanceJob = {
  id: MaintenanceJobId;
  name: string;
  description: string;
  path: string;
  /** When true, `path`'s `:bingoId` segment is filled from the active bingo
   * before the request fires; the job is blocked with a clear message if
   * there isn't one. */
  requiresActiveBingo?: boolean;
};

export const MAINTENANCE_JOBS: readonly MaintenanceJob[] = [
  {
    id: 'static-data-refresh',
    name: 'Static Data Refresh',
    description:
      'Refreshes the cached OSRS skills and activities reference data used across the app. Runs in the background — the response confirms it started, not that it finished.',
    path: '/static-data/refresh',
  },
  {
    id: 'player-snapshot-refresh',
    name: 'Player Snapshot Refresh',
    description:
      'Pulls fresh OSRS hiscores data for every tracked player and stores a new snapshot. Calls the live hiscores API once per player, so it can take a moment.',
    path: '/bingo/players/refresh/snapshots',
  },
  {
    id: 'retake-start-snapshots',
    name: 'Retake Start Snapshots',
    description:
      'Retries start-of-bingo hiscore snapshots for any player on the active bingo who is missing one (e.g. they joined while the hiscores were down). The server also does this every 20 minutes. Idempotent — players who already have a start snapshot are skipped.',
    path: '/bingo/:bingoId/retake-start-snapshots',
    requiresActiveBingo: true,
  },
];

export type MaintenanceJobResult = {
  status: 'success' | 'error';
  message: string;
  /** ISO timestamp of when the response was received. */
  at: string;
};

const initialRunning: Record<MaintenanceJobId, boolean> = {
  'static-data-refresh': false,
  'player-snapshot-refresh': false,
  'retake-start-snapshots': false,
};

const NO_ACTIVE_BINGO_MESSAGE = 'No active bingo found — this job needs one to run against.';

type JobResults = Partial<Record<MaintenanceJobId, MaintenanceJobResult>>;

interface BingoDetailsJson {
  data?: { id?: string | null } | null;
}

interface JobResponseJson {
  error?: unknown;
  message?: unknown;
}

type ActiveBingoOutcome =
  | { kind: 'denied' }
  | { kind: 'failed' }
  | { kind: 'loaded'; bingoId: string | null };

async function fetchActiveBingo(): Promise<ActiveBingoOutcome> {
  try {
    const res = await fetchWithAuth(`${adminUrl()}/bingo/details`);
    if (!res.ok) {
      const info = await describeApiError(res, 'Failed to load bingo details');
      return info.isPermissionError ? { kind: 'denied' } : { kind: 'failed' };
    }
    const json: BingoDetailsJson = await res.json();
    return { kind: 'loaded', bingoId: json.data?.id ?? null };
  } catch {
    // Non-fatal: the retake-snapshots job just stays disabled.
    return { kind: 'failed' };
  }
}

function makeResult(status: MaintenanceJobResult['status'], message: string): MaintenanceJobResult {
  return { status, message, at: new Date().toISOString() };
}

function resolveJobPath(job: MaintenanceJob, activeBingoId: string | null): string {
  return job.requiresActiveBingo && activeBingoId
    ? job.path.replace(':bingoId', activeBingoId)
    : job.path;
}

async function executeJob(
  job: MaintenanceJob,
  activeBingoId: string | null,
): Promise<MaintenanceJobResult> {
  try {
    const res = await fetchWithAuth(`${adminUrl()}${resolveJobPath(job, activeBingoId)}`, {
      method: 'POST',
    });
    const json: JobResponseJson = await res.json().catch((): JobResponseJson => ({}));

    if (!res.ok) {
      throw new Error(typeof json.error === 'string' ? json.error : res.statusText);
    }
    return makeResult('success', typeof json.message === 'string' ? json.message : 'Job completed.');
  } catch (error) {
    return makeResult('error', error instanceof Error ? error.message : `Failed to run ${job.name}.`);
  }
}

interface ActiveBingoState {
  activeBingoId: string | null;
  activeBingoLoading: boolean;
  // True when the gating GET (bingo details) 401/403'd. This is also the
  // only fetch this page makes on mount, so it doubles as the page's
  // permission check. Distinct from a genuine "no active bingo" (retake
  // snapshots just stays disabled), since a caller who can't be here
  // shouldn't see a page full of runnable job cards either (same pattern as
  // BingoDetails/BoardBuilder/BingoOverview).
  permissionDenied: boolean;
}

// Resolved once on mount, the same way BingoDetails/BingoOverview find "the
// current bingo" — this page has no other reason to fetch bingo state.
function useActiveBingo(): ActiveBingoState {
  const [activeBingoId, setActiveBingoId] = useState<string | null>(null);
  const [activeBingoLoading, setActiveBingoLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetchActiveBingo().then((outcome) => {
      if (cancelled) return;
      if (outcome.kind === 'denied') setPermissionDenied(true);
      if (outcome.kind === 'loaded') {
        setPermissionDenied(false);
        setActiveBingoId(outcome.bingoId);
      }
      setActiveBingoLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return { activeBingoId, activeBingoLoading, permissionDenied };
}

interface JobRunnerState {
  running: Record<MaintenanceJobId, boolean>;
  results: JobResults;
  runJob: (job: MaintenanceJob) => Promise<void>;
  dismissResult: (jobId: MaintenanceJobId) => void;
}

function useJobRunner(activeBingoId: string | null): JobRunnerState {
  const [running, setRunning] = useState<Record<MaintenanceJobId, boolean>>(initialRunning);
  const [results, setResults] = useState<JobResults>({});

  const storeResult = useCallback((jobId: MaintenanceJobId, result: MaintenanceJobResult) => {
    setResults((prev) => ({ ...prev, [jobId]: result }));
  }, []);

  const runJob = useCallback(
    async (job: MaintenanceJob) => {
      if (job.requiresActiveBingo && !activeBingoId) {
        storeResult(job.id, makeResult('error', NO_ACTIVE_BINGO_MESSAGE));
        return;
      }

      setRunning((prev) => ({ ...prev, [job.id]: true }));
      try {
        storeResult(job.id, await executeJob(job, activeBingoId));
      } finally {
        setRunning((prev) => ({ ...prev, [job.id]: false }));
      }
    },
    [activeBingoId, storeResult],
  );

  const dismissResult = useCallback((jobId: MaintenanceJobId) => {
    setResults((prev) => {
      const next = { ...prev };
      delete next[jobId];
      return next;
    });
  }, []);

  return { running, results, runJob, dismissResult };
}

export interface MaintenanceState extends ActiveBingoState, JobRunnerState {
  jobs: readonly MaintenanceJob[];
}

/**
 * Drives the manual job-trigger cards on /AdminPanel/Maintenance.
 *
 * Each job is independent: running one doesn't block the others, and a
 * result (or error) from a previous run stays visible until dismissed or
 * the job is re-run.
 */
export function useMaintenance(): MaintenanceState {
  const activeBingo = useActiveBingo();
  const runner = useJobRunner(activeBingo.activeBingoId);
  return { jobs: MAINTENANCE_JOBS, ...activeBingo, ...runner };
}
