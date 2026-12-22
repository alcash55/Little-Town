import { useState, type ReactElement } from 'react';
import { Divider, Stack } from '@mui/material';
import { appColors } from '../../../../layout/Theme';
import { useBingoLifecycle, type LifecycleBingo } from './useBingoLifecycle';
import { LifecycleActions } from './LifecycleActions';
import { LifecycleDialogs, type LifecycleDialogName } from './LifecycleDialogs';
import { LifecycleResults } from './LifecycleResults';

export type BingoLifecycleProps = {
  /** BingoDetails' currently-loaded bingo (active|draft), or null if none. */
  source: LifecycleBingo | null;
  /** Re-fetches BingoDetails' form state — called after Delete/Clone succeed. */
  onChanged: () => void | Promise<void>;
};

/**
 * End Early / Delete / Clone admin controls (TEAM-BRIEF.md Sprint 17, Track
 * B1).
 *
 * Deliberately NOT gated on `source` at the call site (see BingoDetails.tsx)
 * — a successful Delete's own `onChanged` call is what flips BingoDetails'
 * `isBingo` back to false, and that must not race the success alert off the
 * screen before the admin ever sees the purged counts. This component stays
 * mounted and renders null only once there's truly nothing left to act on
 * AND nothing left to report (`hasBingo` and `hasAnyResult` both false) —
 * everything below (buttons, danger zone, dialogs) additionally requires an
 * actual bingo, so they disappear the moment one no longer exists while any
 * lingering result alert stays up until dismissed.
 */
export function BingoLifecycle({ source, onChanged }: BingoLifecycleProps): ReactElement | null {
  const lc = useBingoLifecycle(source, onChanged);
  const [openDialog, setOpenDialog] = useState<LifecycleDialogName | null>(null);

  const { bingo } = lc;
  const hasAnyResult =
    !!lc.endResult || !!lc.endInfo || !!lc.deleteResult || !!lc.cloneResult || lc.cloneConflict;

  if (!bingo && !hasAnyResult) return null;

  return (
    <Stack spacing={2} sx={{ width: '100%' }}>
      <Divider sx={{ width: '100%', borderColor: appColors.subtleBorder }} />
      {bingo && (
        <LifecycleActions
          bingo={bingo}
          onEnd={() => setOpenDialog('end')}
          onClone={() => setOpenDialog('clone')}
          onDelete={() => setOpenDialog('delete')}
        />
      )}
      <LifecycleResults lc={lc} />
      {bingo && (
        <LifecycleDialogs
          bingo={bingo}
          lc={lc}
          open={openDialog}
          onClose={() => setOpenDialog(null)}
        />
      )}
    </Stack>
  );
}
