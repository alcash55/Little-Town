import { useId, type ReactElement } from 'react';
import { alpha } from '@mui/material/styles';
import { Alert, Button, Card, CardContent, CircularProgress, Typography } from '@mui/material';
import SyncIcon from '@mui/icons-material/Sync';
import { appColors } from '../../../../layout/Theme';
import { textPrimary, textSecondary } from '../TeamDrafter/teamDrafterStyles';
import type { MaintenanceJob, MaintenanceJobResult } from './useMaintenance';

const fmt = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** Visible disabled styling for outlined buttons against the dark card —
 * mirrors ScreenshotCard's disabledOutlinedSx. */
const disabledOutlinedSx = {
  '&.Mui-disabled': {
    color: 'rgba(255,255,255,0.38)',
    borderColor: 'rgba(255,255,255,0.18)',
  },
};

export type MaintenanceJobCardProps = {
  job: MaintenanceJob;
  running: boolean;
  result?: MaintenanceJobResult;
  onRun: () => void;
  onDismissResult: () => void;
  /** Set when the job can't be run right now (e.g. no active bingo) — the
   * button stays disabled and the reason shows as text under it. */
  disabledReason?: string;
};

function RunButton({
  running,
  disabled,
  onRun,
  describedBy,
}: {
  running: boolean;
  disabled: boolean;
  onRun: () => void;
  describedBy?: string;
}): ReactElement {
  return (
    <Button
      variant="outlined"
      disabled={disabled}
      aria-describedby={describedBy}
      onClick={onRun}
      aria-busy={running}
      startIcon={running ? <CircularProgress size={16} sx={{ color: 'inherit' }} /> : <SyncIcon />}
      sx={{
        alignSelf: 'flex-start',
        color: appColors.accent,
        borderColor: appColors.accent,
        '&:hover': {
          borderColor: appColors.accent,
          bgcolor: alpha(appColors.accent, 0.08),
        },
        ...disabledOutlinedSx,
      }}
    >
      {running ? 'Running…' : 'Run'}
    </Button>
  );
}

function ResultAlert({
  result,
  onDismiss,
}: {
  result: MaintenanceJobResult;
  onDismiss: () => void;
}): ReactElement {
  return (
    <Alert severity={result.status === 'success' ? 'success' : 'error'} onClose={onDismiss}>
      <Typography variant="body2">{result.message}</Typography>
      <Typography variant="caption" sx={{ display: 'block', opacity: 0.8, mt: 0.25 }}>
        {fmt(result.at)}
      </Typography>
    </Alert>
  );
}

export function MaintenanceJobCard({
  job,
  running,
  result,
  onRun,
  onDismissResult,
  disabledReason,
}: MaintenanceJobCardProps): ReactElement {
  const reasonId = useId();
  return (
    <Card sx={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column' }}>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, flexGrow: 1 }}>
        <Typography variant="h3" component="h2" sx={{ fontSize: 18, color: textPrimary }}>
          {job.name}
        </Typography>
        <Typography variant="body2" sx={{ color: textSecondary }}>
          {job.description}
        </Typography>

        <RunButton
          running={running}
          disabled={running || !!disabledReason}
          onRun={onRun}
          describedBy={disabledReason ? reasonId : undefined}
        />
        {disabledReason && (
          <Typography id={reasonId} variant="caption" sx={{ color: textSecondary }}>
            {disabledReason}
          </Typography>
        )}

        {result && <ResultAlert result={result} onDismiss={onDismissResult} />}
      </CardContent>
    </Card>
  );
}
