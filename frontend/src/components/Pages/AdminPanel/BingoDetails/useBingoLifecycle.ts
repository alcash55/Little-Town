import { useCallback, useState } from 'react';
import { useCloneBingo } from './useCloneBingo';
import { useDeleteBingo } from './useDeleteBingo';
import { useEndEarly } from './useEndEarly';
import type { ActionOptions, LifecycleBingo, SetBingo } from './lifecycleShared';

export type {
  CloneInput,
  CloneResult,
  EndResult,
  LifecycleBingo,
  PurgedCounts,
} from './lifecycleShared';

/**
 * Drives the End Early / Delete / Clone admin controls on BingoDetails
 * (TEAM-BRIEF.md Sprint 17, Track B1). All three hit the frozen
 * `/api/admin/bingo/...` contracts documented there verbatim.
 *
 * `source` is BingoDetails' own "current bingo" (active|draft, from
 * useBingoDetails/GET /api/admin/bingo/details). This hook mirrors it into
 * local state rather than reading it directly so the panel survives the
 * parent's post-action state:
 *  - After End Early, `/bingo/details` stops returning the (now complete)
 *    bingo on the next refetch — but Clone still needs its id as
 *    `sourceBingoId`, so the mirror is updated to `status: 'complete'`
 *    in place instead of being cleared.
 *  - After Delete, there is genuinely nothing left to mirror, so it's
 *    cleared explicitly and `onChanged` (BingoDetails' refetchBingo) is
 *    called to reset the create/edit form above it.
 *  - After Clone, `onChanged` is called so the page picks up the new draft
 *    it just created — the closest equivalent to "route the admin to the
 *    new draft" available without a per-bingo-id URL to navigate to.
 */
/**
 * Local copy of `source` that follows it whenever its id, name or status
 * changes, but can also be moved by End (status) and Delete (null) without
 * waiting for the parent. Re-synced during render rather than in an effect so
 * there is no extra committed frame with stale data.
 */
function sameBingo(a: LifecycleBingo, b: LifecycleBingo | null): boolean {
  return a.id === b?.id && a.name === b.name && a.status === b.status;
}

function useMirroredBingo(source: LifecycleBingo | null): {
  bingo: LifecycleBingo | null;
  setBingo: SetBingo;
} {
  const [bingo, setBingoState] = useState<LifecycleBingo | null>(source);
  const [seen, setSeen] = useState<LifecycleBingo | null>(source);
  if (source?.id && !sameBingo(source, seen)) {
    setSeen(source);
    setBingoState(source);
  }
  const setBingo = useCallback<SetBingo>((update) => setBingoState(update), []);
  return { bingo, setBingo };
}

export type BingoLifecycleState = ReturnType<typeof useEndEarly> &
  ReturnType<typeof useDeleteBingo> &
  ReturnType<typeof useCloneBingo> & { bingo: LifecycleBingo | null };

export function useBingoLifecycle(
  source: LifecycleBingo | null,
  onChanged: () => void | Promise<void>,
): BingoLifecycleState {
  const { bingo, setBingo } = useMirroredBingo(source);
  const options: ActionOptions = { bingo, setBingo, onChanged };
  return {
    bingo,
    ...useEndEarly(options),
    ...useDeleteBingo(options),
    ...useCloneBingo(options),
  };
}
