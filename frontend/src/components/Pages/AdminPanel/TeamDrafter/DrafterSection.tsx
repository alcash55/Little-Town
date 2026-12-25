import type { ReactElement } from 'react';
import { Stack, Typography } from '@mui/material';
import { DrafterTab } from './DrafterTab';
import { textSecondary } from './teamDrafterStyles';
import type { TeamDrafterState } from './useTeamDrafter';

export function DrafterSection({ hook }: { hook: TeamDrafterState }): ReactElement {
  return (
    <Stack spacing={2} sx={{ width: '100%' }}>
      <Typography variant="body1" sx={{ color: textSecondary, fontSize: 14 }}>
        Drag players from the pool into a team. Once the pool is empty you can submit to save
        assignments.
      </Typography>
      <DrafterTab
        teams={hook.teams}
        draftItems={hook.draftItems}
        setDraftItems={hook.setDraftItems}
        savedDraftItems={hook.savedDraftItems}
        captainRsns={hook.captainRsns}
        anyTeamHasPlayers={hook.anyTeamHasPlayers}
        poolIsEmpty={hook.poolIsEmpty}
        showSubmitButton={hook.poolIsEmpty || hook.teamsEverSubmitted}
        submitTeamsDisabled={hook.submitTeamsDisabled}
        submitTeamsLabel={hook.submitTeamsLabel}
        submitting={hook.submitting}
        submitError={hook.submitError}
        submitSuccess={hook.submitSuccess}
        submitDraft={hook.submitDraft}
        resetDraft={hook.resetDraft}
        loadingBingo={hook.loadingBingo}
        hasBingo={hook.hasBingo}
        bingoError={hook.bingoError}
        loadingPlayers={hook.loadingPlayers}
        playersError={hook.playersError}
        reloadPlayers={hook.reloadPlayers}
        unclaimedRsnSet={hook.unclaimedRsnSet}
      />
    </Stack>
  );
}
