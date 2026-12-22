import { useCallback, useState } from 'react';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import {
  BASE_URL,
  errorMessage,
  failFromResponse,
  type ActionOptions,
  type CloneInput,
  type CloneResult,
} from './lifecycleShared';

interface CloneBody {
  data: { id: string; name: string; tilesCloned: number };
}

type CloneOutcome = { kind: 'conflict' } | { kind: 'cloned'; result: CloneResult };

async function requestClone(args: {
  sourceBingoId: string;
  input: CloneInput;
}): Promise<CloneOutcome> {
  const res = await fetchWithAuth(`${BASE_URL}/bingo/clone`, {
    method: 'POST',
    body: JSON.stringify({ sourceBingoId: args.sourceBingoId, ...args.input }),
  });
  if (res.status === 409) return { kind: 'conflict' };
  if (!res.ok) return await failFromResponse(res, 'Failed to clone bingo');
  const json: CloneBody = await res.json();
  return {
    kind: 'cloned',
    result: { id: json.data.id, name: json.data.name, tilesCloned: json.data.tilesCloned },
  };
}

export function useCloneBingo({ bingo, onChanged }: ActionOptions): {
  cloning: boolean;
  cloneResult: CloneResult | null;
  cloneError: string | null;
  cloneConflict: boolean;
  cloneBingo: (input: CloneInput) => Promise<boolean>;
  dismissCloneResult: () => void;
} {
  const [cloning, setCloning] = useState(false);
  const [cloneResult, setCloneResult] = useState<CloneResult | null>(null);
  const [cloneError, setCloneError] = useState<string | null>(null);
  // 409 "an active bingo already exists": the one clone-specific case that
  // gets a "here's what to do" message rather than a raw error string.
  const [cloneConflict, setCloneConflict] = useState(false);
  const id = bingo?.id;

  const cloneBingo = useCallback(
    async (input: CloneInput): Promise<boolean> => {
      if (!id) return false;
      setCloning(true);
      setCloneError(null);
      setCloneConflict(false);
      try {
        const outcome = await requestClone({ sourceBingoId: id, input });
        if (outcome.kind === 'conflict') {
          setCloneConflict(true);
          return true;
        }
        setCloneResult(outcome.result);
        await onChanged();
        return true;
      } catch (error) {
        setCloneError(errorMessage(error));
        return false;
      } finally {
        setCloning(false);
      }
    },
    [id, onChanged],
  );

  const dismissCloneResult = useCallback(() => {
    setCloneResult(null);
    setCloneError(null);
    setCloneConflict(false);
  }, []);

  return { cloning, cloneResult, cloneError, cloneConflict, cloneBingo, dismissCloneResult };
}

