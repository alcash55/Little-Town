import GppMaybeIcon from '@mui/icons-material/GppMaybe';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { Alert, Button, Stack, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import type { UnresolvableTile } from './bingoOverviewTypes';

const SCREENSHOTS_HREF = '/AdminPanel/ScreenshotSubmission';

function plural(count: number, [one, many]: [string, string]): string {
  return count > 1 ? many : one;
}

function ReviewButton({ href, label }: { href: string; label: string }): ReactElement {
  return (
    <Button size="small" color="inherit" href={href}>
      {label}
    </Button>
  );
}

export function HistoryDeletionAlert({
  bingoName,
  deletionAt,
}: {
  bingoName: string;
  deletionAt: string;
}): ReactElement {
  return (
    <Alert severity="warning" icon={<WarningAmberIcon />} sx={{ width: '100%' }}>
      Hiscore history for {bingoName} is scheduled for deletion on{' '}
      <time dateTime={deletionAt}>{new Date(deletionAt).toUTCString()}</time>. Export or review this
      bingo&apos;s scores before then.
    </Alert>
  );
}

/**
 * A bingo completes without waiting on its pending submissions. This banner
 * reads the count from GET /bingo/latest and stays until it reaches 0. Icon
 * and bold copy give it a non-color cue, since it is the most actionable
 * state a completed bingo can be in.
 */
export function EndedPendingAlert({ count }: { count: number }): ReactElement {
  return (
    <Alert
      severity="warning"
      variant="filled"
      icon={<WarningAmberIcon />}
      action={<ReviewButton href={SCREENSHOTS_HREF} label="Review" />}
      sx={{ width: '100%' }}
    >
      <Typography variant="body2" sx={{ fontWeight: 700 }}>
        Bingo ended with {count} screenshot{plural(count, ['', 's'])} awaiting review
      </Typography>
    </Alert>
  );
}

/** Only Drops tiles reach this queue. Kill Count and Experience tiles verify from the hiscores. */
export function PendingReviewAlert({ count }: { count: number }): ReactElement {
  return (
    <Alert
      severity="warning"
      icon={<WarningAmberIcon />}
      action={<ReviewButton href={SCREENSHOTS_HREF} label="Review" />}
      sx={{ width: '100%' }}
    >
      {count} drop screenshot{plural(count, ['', 's'])} pending review
    </Alert>
  );
}

export function StaleRsnAlert({ count }: { count: number }): ReactElement {
  return (
    <Alert severity="warning" icon={<GppMaybeIcon />} sx={{ width: '100%' }}>
      {count} player{plural(count, [' has', 's have'])} an RSN that may have changed — see the
      flagged rows in Player Stats below.
    </Alert>
  );
}

/**
 * Drops tiles a team completed with no player picked at approval time. The
 * KPI totals already count them, but the Player Stats table can only show
 * what is attributed to someone. Links to the "Needs Player Attribution"
 * worklist on the Screenshot Submissions page.
 */
export function AttributionGapAlert({ count }: { count: number }): ReactElement {
  return (
    <Alert
      severity="info"
      icon={<GppMaybeIcon />}
      action={<ReviewButton href={SCREENSHOTS_HREF} label="Attribute" />}
      sx={{ width: '100%' }}
    >
      {count} Drops tile completion{plural(count, [' is', 's are'])} not linked to a specific player
      (approved without picking one) — counted in the totals above, but won&apos;t appear in the
      Player Stats table below until fixed on the Screenshot Submissions page&apos;s &quot;Needs
      Player Attribution&quot; list.
    </Alert>
  );
}

/**
 * Kill Count and Experience tiles whose task text did not map to a hiscore
 * metric can never auto-complete. The fix is almost always retyping the task
 * to match the hiscores autocomplete vocabulary in Board Builder.
 */
export function UnresolvableTilesAlert({ tiles }: { tiles: UnresolvableTile[] }): ReactElement {
  return (
    <Alert
      severity="error"
      icon={<ReportProblemIcon />}
      action={<ReviewButton href="/AdminPanel/BoardBuilder" label="Fix in Board Builder" />}
      sx={{ width: '100%' }}
    >
      <Stack spacing={0.5}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {tiles.length} tile{plural(tiles.length, ['', 's'])} can&apos;t auto-verify — task text
          doesn&apos;t match a hiscores metric.
        </Typography>
        <Typography variant="body2" component="span">
          {tiles.map((t, i) => (
            <span key={t.id}>
              {i > 0 && ', '}
              &quot;{t.task}&quot; ({t.type})
            </span>
          ))}
        </Typography>
      </Stack>
    </Alert>
  );
}
