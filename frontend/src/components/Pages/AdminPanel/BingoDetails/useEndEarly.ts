import { useCallback, useState } from 'react';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { describeApiError } from '../../../../utils/apiError';
import {
  BASE_URL,
  errorMessage,
  failFromResponse,
  type ActionOptions,
  type EndResult,
} from './lifecycleShared';

interface EndBody {
  data: { endedAt: string; pendingScreenshots: number };
}

type EndOutcome =
  | { kind: 'not-active'; message: string }
  | { kind: 'ended'; result: Omit<EndResult, 'name'> };

async function requestEnd(id: string): Promise<EndOutcome> {
  const res = await fetchWithAuth(`${BASE_URL}/bingo/${id}/end`, { method: 'POST' });
  if (res.status === 409) {
    const info = await describeApiError(res, 'Bingo is not active');
    return { kind: 'not-active', message: info.message };
  }
  if (!res.ok) return await failFromResponse(res, 'Failed to end bingo');
  const json: EndBody = await res.json();
  return {
    kind: 'ended',
    result: { endedAt: json.data.endedAt, pendingScreenshots: json.data.pendingScreenshots },
  };
}

export function useEndEarly({ bingo, setBingo }: ActionOptions): {
  ending: boolean;
  endResult: EndResult | null;
  endInfo: string | null;
  endError: string | null;
  endEarly: () => Promise<boolean>;
  dismissEndResult: () => void;
} {
  const [ending, setEnding] = useState(false);
  const [endResult, setEndResult] = useState<EndResult | null>(null);
  // 409 "Bingo is not active" is information, not a failure (frozen contract).
  const [endInfo, setEndInfo] = useState<string | null>(null);
  const [endError, setEndError] = useState<string | null>(null);
  const id = bingo?.id;
  const name = bingo?.name;

  // Returns whether the dialog that triggered this is safe to auto-close:
  // true for both a real success and the 409 "not active" info case (neither
  // needs the admin to retry anything), false only for a genuine failure
  // (network/5xx), which stays open so the error is visible next to the
  // Confirm button instead of getting lost on the page below.
  const endEarly = useCallback(async (): Promise<boolean> => {
    if (!id || name === undefined) return false;
    setEnding(true);
    setEndError(null);
    setEndInfo(null);
    setEndResult(null);
    try {
      const outcome = await requestEnd(id);
      if (outcome.kind === 'not-active') {
        setEndInfo(outcome.message);
        return true;
      }
      setEndResult({ name, ...outcome.result });
      setBingo((b) => (b ? { ...b, status: 'complete' } : b));
      return true;
    } catch (error) {
      setEndError(errorMessage(error));
      return false;
    } finally {
      setEnding(false);
    }
  }, [id, name, setBingo]);

  const dismissEndResult = useCallback(() => {
    setEndResult(null);
    setEndInfo(null);
    setEndError(null);
  }, []);

  return { ending, endResult, endInfo, endError, endEarly, dismissEndResult };
}

