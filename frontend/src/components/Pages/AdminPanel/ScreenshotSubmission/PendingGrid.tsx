import type { ReactElement } from 'react';
import { Box } from '@mui/material';
import { ScreenshotCard } from './ScreenshotCard';
import type { ScreenshotSubmissionState } from './useScreenshotSubmission';

interface PendingGridProps {
  state: ScreenshotSubmissionState;
}

export function PendingGrid({ state }: PendingGridProps): ReactElement {
  const { reviewing, reviewError } = state;
  return (
    <Box
      aria-busy={state.refreshing}
      sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, width: '100%' }}
    >
      {state.pending.map((submission) => (
        <ScreenshotCard
          key={submission.id}
          submission={submission}
          tileOptions={state.tileOptions}
          teams={state.teams}
          players={state.players}
          boardMissingTileIds={state.boardMissingTileIds}
          boardHasNoDropsTiles={state.boardHasNoDropsTiles}
          tileId={state.tileSelection[submission.id]}
          teamId={state.teamSelection[submission.id]}
          playerId={state.playerSelection[submission.id]}
          onTileChange={(tileId) => state.setTileForSubmission(submission.id, tileId)}
          onTeamChange={(teamId) => state.setTeamForSubmission(submission.id, teamId)}
          onPlayerChange={(playerId) => state.setPlayerForSubmission(submission.id, playerId)}
          onApprove={() => void state.approve(submission.id)}
          onDeny={() => void state.deny(submission.id)}
          isApproving={reviewing?.id === submission.id && reviewing.action === 'approve'}
          isDenying={reviewing?.id === submission.id && reviewing.action === 'deny'}
          error={reviewError[submission.id]}
          onDismissError={() => state.dismissReviewError(submission.id)}
        />
      ))}
    </Box>
  );
}
