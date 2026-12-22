import type { ReactElement } from 'react';
import { Alert, Card, CardContent, Stack, Typography } from '@mui/material';
import { textPrimary, textSecondary } from '../TeamDrafter/teamDrafterStyles';
import { formatSubmissionTime } from './formatSubmissionTime';
import { ReviewButtons } from './ReviewButtons';
import { ReviewFields, type ReviewFieldsProps } from './ReviewFields';
import { ScreenshotImage } from './ScreenshotImage';
import type { PendingScreenshotSubmission } from './screenshotTypes';

export interface ScreenshotCardProps extends Omit<ReviewFieldsProps, 'submissionId' | 'busy'> {
  submission: PendingScreenshotSubmission;
  onApprove: () => void;
  onDeny: () => void;
  isApproving: boolean;
  isDenying: boolean;
  error?: string;
  onDismissError: () => void;
}

function SubmissionHeader({
  submission,
}: {
  submission: PendingScreenshotSubmission;
}): ReactElement {
  return (
    <Stack spacing={0.25}>
      <Typography variant="body2" sx={{ fontWeight: 600, color: textPrimary }}>
        {submission.submittedBy}
      </Typography>
      <Typography variant="caption" sx={{ color: textSecondary }}>
        Submitted {formatSubmissionTime(submission.submittedAt)}
      </Typography>
    </Stack>
  );
}

export function ScreenshotCard(props: ScreenshotCardProps): ReactElement {
  const { submission, error } = props;
  const busy = props.isApproving || props.isDenying;
  // Approving requires a player, so Approve stays disabled until the tile,
  // team, and player are all chosen.
  const complete = !!props.tileId && !!props.teamId && !!props.playerId;

  return (
    <Card sx={{ width: '100%', maxWidth: 380, display: 'flex', flexDirection: 'column' }}>
      <ScreenshotImage
        key={submission.imageUrl ?? ''}
        imageUrl={submission.imageUrl}
        submittedBy={submission.submittedBy}
      />
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, flexGrow: 1 }}>
        <SubmissionHeader submission={submission} />
        <ReviewFields {...props} submissionId={submission.id} busy={busy} />
        {error && (
          <Alert severity="error" onClose={props.onDismissError}>
            {error}
          </Alert>
        )}
        <ReviewButtons
          canApprove={!busy && complete}
          busy={busy}
          isApproving={props.isApproving}
          isDenying={props.isDenying}
          onApprove={props.onApprove}
          onDeny={props.onDeny}
        />
        {!busy && !complete && (
          <Typography variant="caption" sx={{ color: textSecondary, mt: -1 }}>
            Pick a tile, team, and player to approve.
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
