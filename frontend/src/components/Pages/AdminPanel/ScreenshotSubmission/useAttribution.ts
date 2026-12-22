import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';
import { omitKey } from './omitKey';
import { requestAttribution } from './screenshotApi';
import type { UnattributedSubmission } from './screenshotTypes';

export interface Attribution {
  attributionSelection: Record<string, string>;
  setPlayerForAttribution: (submissionId: string, playerId: string) => void;
  attributing: string | null;
  attributionError: Record<string, string>;
  dismissAttributionError: (submissionId: string) => void;
  attribute: (submissionId: string) => Promise<void>;
}

/** Backfills player_id on an already-approved submission (PATCH .../attribute). */
export function useAttribution(
  setUnattributed: Dispatch<SetStateAction<UnattributedSubmission[]>>,
): Attribution {
  const [attributionSelection, setAttributionSelection] = useState<Record<string, string>>({});
  const [attributing, setAttributing] = useState<string | null>(null);
  const [attributionError, setAttributionError] = useState<Record<string, string>>({});

  const setPlayerForAttribution = useCallback((submissionId: string, playerId: string) => {
    setAttributionSelection((prev) => ({ ...prev, [submissionId]: playerId }));
  }, []);

  const dismissAttributionError = useCallback((submissionId: string) => {
    setAttributionError((prev) => omitKey(prev, submissionId));
  }, []);

  const attribute = useCallback(
    async (submissionId: string) => {
      const playerId = attributionSelection[submissionId];
      if (!playerId) return;

      setAttributing(submissionId);
      setAttributionError((prev) => omitKey(prev, submissionId));
      const failure = await requestAttribution(submissionId, playerId);
      if (failure === null) {
        setUnattributed((prev) => prev.filter((s) => s.id !== submissionId));
        setAttributionSelection((prev) => omitKey(prev, submissionId));
      } else {
        setAttributionError((prev) => ({ ...prev, [submissionId]: failure }));
      }
      setAttributing(null);
    },
    [attributionSelection, setUnattributed],
  );

  return {
    attributionSelection,
    setPlayerForAttribution,
    attributing,
    attributionError,
    dismissAttributionError,
    attribute,
  };
}
