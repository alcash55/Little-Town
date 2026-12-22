import { useCallback, useState } from 'react';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import {
  BASE_URL,
  errorMessage,
  failFromResponse,
  type ActionOptions,
  type PurgedCounts,
} from './lifecycleShared';

interface DeleteBody {
  data: { purged: PurgedCounts };
}

export function useDeleteBingo({ bingo, setBingo, onChanged }: ActionOptions): {
  deleting: boolean;
  deleteResult: PurgedCounts | null;
  deleteError: string | null;
  deleteBingo: (confirmationText: string) => Promise<boolean>;
  dismissDeleteResult: () => void;
} {
  const [deleting, setDeleting] = useState(false);
  const [deleteResult, setDeleteResult] = useState<PurgedCounts | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const id = bingo?.id;

  const deleteBingo = useCallback(
    async (confirmationText: string): Promise<boolean> => {
      if (!id) return false;
      setDeleting(true);
      setDeleteError(null);
      try {
        const res = await fetchWithAuth(`${BASE_URL}/bingo/${id}`, {
          method: 'DELETE',
          // Both halves of the double-gate go on every delete request,
          // regardless of the bingo's status. The server only enforces
          // them for status='active', but requiring the same typed
          // confirmation client-side for every delete is deliberate: this
          // is the only destructive endpoint in the app and it should
          // never be one accidental click.
          headers: { 'X-Confirm-Delete': confirmationText },
          body: JSON.stringify({ force: true }),
        });
        if (!res.ok) return await failFromResponse(res, 'Failed to delete bingo');
        const json: DeleteBody = await res.json();
        setDeleteResult(json.data.purged);
        setBingo(() => null);
        await onChanged();
        return true;
      } catch (error) {
        setDeleteError(errorMessage(error));
        return false;
      } finally {
        setDeleting(false);
      }
    },
    [id, onChanged, setBingo],
  );

  const dismissDeleteResult = useCallback(() => {
    setDeleteResult(null);
    setDeleteError(null);
  }, []);

  return { deleting, deleteResult, deleteError, deleteBingo, dismissDeleteResult };
}

