import type { ReactElement } from 'react';
import { Alert } from '@mui/material';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import type { ReviewBingoContext } from './screenshotTypes';

interface ScreenshotNoticesProps {
  bingo: ReviewBingoContext | null;
}

function formatEndDate(iso: string | null | undefined): string {
  return iso
    ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : '—';
}

/**
 * Two up-front notes. Kill Count and Experience tiles auto-verify from the
 * hiscores, so this page only holds Drops tiles. And once the bingo has
 * ended, an admin landing here needs to know a "just ended" queue from an
 * active one. Pending submissions stay fully reviewable after completion.
 */
export function ScreenshotNotices({ bingo }: ScreenshotNoticesProps): ReactElement {
  return (
    <>
      <Alert severity="info" sx={{ width: '100%' }}>
        KC/XP tiles verify automatically from the hiscores — no review needed. Screenshots here are
        for <strong>Drops</strong> tiles only, and approving one now requires picking the player who
        got the drop.
      </Alert>
      {bingo?.status === 'complete' && (
        <Alert severity="warning" icon={<EventBusyIcon />} sx={{ width: '100%' }}>
          <strong>{bingo.name}</strong> ended {formatEndDate(bingo.endDate)} — resolve the remaining
          screenshots below.
        </Alert>
      )}
    </>
  );
}
