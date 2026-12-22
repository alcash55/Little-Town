import { useCallback } from 'react';
import type { BingoConfig } from '../BingoDetails/useBingoDetails';
import { requestDetails, requestLatest } from './bingoResolveApi';
import type { DetailsOutcome, LatestOutcome } from './bingoResolveApi';
import { useBingoSlots } from './useBingoSlots';
import type { BingoSlots } from './useBingoSlots';
import type { OverviewRecorder } from './bingoOverviewTypes';

export interface ResolvedBingo extends Omit<BingoSlots, 'applyBingo' | 'resetBingo'> {
  /** Resolves "the bingo": active/draft details first, then the latest one. */
  fetchBingo: () => Promise<BingoConfig | null>;
}

type LatestApplier = Pick<
  BingoSlots,
  'resetBingo' | 'applyLatestData' | 'setPermissionDenied' | 'setError'
>;

interface LatestApplication {
  outcome: LatestOutcome;
  slots: LatestApplier;
  record: OverviewRecorder;
}

function applyLatest({ outcome, slots, record }: LatestApplication): BingoConfig | null {
  switch (outcome.kind) {
    case 'denied':
      slots.setPermissionDenied(true);
      slots.resetBingo();
      return null;
    case 'failed':
      slots.setError(outcome.message);
      slots.resetBingo();
      return null;
    case 'threw':
      slots.setError(outcome.message);
      return null;
    case 'loaded':
      slots.setPermissionDenied(false);
      slots.applyLatestData(outcome.data, record);
      return outcome.data?.bingo ?? null;
  }
}

type DetailsApplier = Pick<
  BingoSlots,
  'applyBingo' | 'applyDetailsData' | 'setPermissionDenied' | 'setError'
>;

type TerminalDetails = Extract<DetailsOutcome, { kind: 'denied' | 'failed' | 'threw' | 'loaded' }>;

function applyDetails(outcome: TerminalDetails, slots: DetailsApplier): BingoConfig | null {
  switch (outcome.kind) {
    case 'denied':
      slots.setPermissionDenied(true);
      slots.applyBingo(null);
      return null;
    case 'failed':
      slots.setError(outcome.message);
      slots.applyBingo(null);
      return null;
    case 'threw':
      slots.setError(outcome.message);
      return null;
    case 'loaded':
      slots.setPermissionDenied(false);
      slots.applyDetailsData(outcome.data);
      return outcome.data;
  }
}

export function useResolvedBingo(record: OverviewRecorder): ResolvedBingo {
  const { applyBingo, resetBingo, ...slots } = useBingoSlots();
  const { applyLatestData, applyDetailsData, setPermissionDenied, setError } = slots;

  const fetchLatest = useCallback(async (): Promise<BingoConfig | null> => {
    const outcome = await requestLatest();
    const slots = { resetBingo, applyLatestData, setPermissionDenied, setError };
    return applyLatest({ outcome, slots, record });
  }, [resetBingo, applyLatestData, setPermissionDenied, setError, record]);

  const fetchBingo = useCallback(async (): Promise<BingoConfig | null> => {
    const outcome = await requestDetails();
    if (outcome.kind === 'missing') return fetchLatest();
    if (outcome.kind === 'empty') {
      // The bingo details endpoint is active/draft-only, so a just-completed
      // bingo also reports none here.
      setPermissionDenied(false);
      return fetchLatest();
    }
    return applyDetails(outcome, { applyBingo, applyDetailsData, setPermissionDenied, setError });
  }, [fetchLatest, applyBingo, applyDetailsData, setPermissionDenied, setError]);

  return { ...slots, fetchBingo };
}
