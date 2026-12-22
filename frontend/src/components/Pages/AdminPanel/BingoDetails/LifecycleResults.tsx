import type { ReactElement } from 'react';
import { Alert, Button } from '@mui/material';
import { Link } from 'react-router-dom';
import type { BingoLifecycleState, PurgedCounts, EndResult } from './useBingoLifecycle';

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

function EndedAlert({ result, onClose }: { result: EndResult; onClose: () => void }): ReactElement {
  return (
    <Alert severity="success" onClose={onClose} sx={{ width: '100%' }}>
      Ended &quot;{result.name}&quot; early. {plural(result.pendingScreenshots, 'screenshot')} still
      awaiting review.
      {result.pendingScreenshots > 0 && (
        <>
          {' '}
          <Button
            component={Link}
            to="/AdminPanel/ScreenshotSubmission"
            size="small"
            sx={{ color: 'inherit', textDecoration: 'underline', p: 0, minWidth: 0 }}
          >
            Review now
          </Button>
        </>
      )}
    </Alert>
  );
}

function DeletedAlert({
  purged,
  onClose,
}: {
  purged: PurgedCounts;
  onClose: () => void;
}): ReactElement {
  const parts = [
    '1 bingo',
    plural(purged.teams, 'team'),
    plural(purged.tiles, 'tile'),
    plural(purged.players, 'player'),
    plural(purged.submissions, 'submission'),
    plural(purged.storageObjects, 'image'),
  ];
  return (
    <Alert severity="success" onClose={onClose} sx={{ width: '100%' }}>
      Deleted {parts.join(', ')}.
    </Alert>
  );
}

/** Success, info and conflict alerts for the three lifecycle actions. */
export function LifecycleResults({ lc }: { lc: BingoLifecycleState }): ReactElement {
  const { endResult, endInfo, deleteResult, cloneResult, cloneConflict } = lc;
  return (
    <>
      {endResult && <EndedAlert result={endResult} onClose={lc.dismissEndResult} />}
      {endInfo && (
        <Alert severity="info" onClose={lc.dismissEndResult} sx={{ width: '100%' }}>
          {endInfo}
        </Alert>
      )}
      {deleteResult && <DeletedAlert purged={deleteResult} onClose={lc.dismissDeleteResult} />}
      {cloneResult && (
        <Alert severity="success" onClose={lc.dismissCloneResult} sx={{ width: '100%' }}>
          Cloned into new draft &quot;{cloneResult.name}&quot; — {plural(cloneResult.tilesCloned, 'tile')}{' '}
          copied. It&apos;s now loaded above for editing.
        </Alert>
      )}
      {cloneConflict && (
        <Alert severity="warning" onClose={lc.dismissCloneResult} sx={{ width: '100%' }}>
          An active bingo already exists — end or delete it first, then clone again.
        </Alert>
      )}
    </>
  );
}
