import type { ReactElement } from 'react';
import { Alert, Box, Typography } from '@mui/material';
import { textSecondary } from '../TeamDrafter/teamDrafterStyles';
import { UnattributedCard } from './UnattributedCard';
import type { ScreenshotSubmissionState } from './useScreenshotSubmission';

interface AttributionSectionProps {
  state: ScreenshotSubmissionState;
}

/**
 * Attribution backfill: approved submissions with no player picked. They
 * already count at the team level, and this is how an admin fills in the
 * per-player link afterward. It is a sibling of the pending queue, not part
 * of its empty state, so it shows even when the queue is empty. A failed
 * load shows an alert so it never looks like an empty worklist.
 */
export function AttributionSection({ state }: AttributionSectionProps): ReactElement {
  const { unattributed, unattributedError } = state;
  return (
    <>
      {unattributedError && (
        <Alert severity="warning" sx={{ width: '100%' }} onClose={state.dismissUnattributedError}>
          {unattributedError}
        </Alert>
      )}
      {unattributed.length > 0 && (
        <>
          <Typography variant="h3" component="h2" sx={{ fontSize: 18, width: '100%', mt: 2 }}>
            Needs Player Attribution
          </Typography>
          <Typography variant="body2" sx={{ color: textSecondary, width: '100%' }}>
            {unattributed.length} approved Drops submission
            {unattributed.length > 1 ? 's were' : ' was'} approved without picking a player —
            already counted for the team, but won&apos;t show up per-player until attributed here.
            (KC/XP tiles auto-verify and never need attribution — this list is Drops only.)
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, width: '100%' }}>
            {unattributed.map((submission) => (
              <UnattributedCard
                key={submission.id}
                submission={submission}
                players={state.players}
                playerId={state.attributionSelection[submission.id]}
                onPlayerChange={(playerId) =>
                  state.setPlayerForAttribution(submission.id, playerId)
                }
                onAttribute={() => void state.attribute(submission.id)}
                isAttributing={state.attributing === submission.id}
                error={state.attributionError[submission.id]}
                onDismissError={() => state.dismissAttributionError(submission.id)}
              />
            ))}
          </Box>
        </>
      )}
    </>
  );
}
