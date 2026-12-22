import type { ReactElement } from 'react';
import { Alert, Box, CircularProgress } from '@mui/material';
import { appColors } from '../../../../layout/Theme/appColors';
import { DrafterActions, type DrafterActionsProps } from './DrafterActions';
import { DrafterBoard, type DrafterBoardProps } from './DrafterBoard';

export type DrafterTabProps = DrafterBoardProps &
  DrafterActionsProps & {
    poolIsEmpty: boolean;
    submitError: string | null;
    submitSuccess: boolean;
    loadingBingo: boolean;
    bingoError: string | null;
  };

export function DrafterTab(props: DrafterTabProps): ReactElement {
  const { loadingBingo, bingoError, teams, submitError, submitSuccess } = props;

  if (loadingBingo) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', pt: 6 }}>
        <CircularProgress sx={{ color: appColors.accent }} />
      </Box>
    );
  }

  if (bingoError) return <Alert severity="error">{bingoError}</Alert>;

  if (teams.length === 0) {
    return (
      <Alert severity="info">
        No teams found for the active bingo. Set up teams in Bingo Details first.
      </Alert>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
      <Alert severity="info">
        Drag players from the pool into a team. Move players between teams or reorder them.
        Keyboard: Space to pick up, arrow keys to move, Space to drop.
      </Alert>
      {submitError && <Alert severity="error">{submitError}</Alert>}
      {submitSuccess && <Alert severity="success">Teams saved successfully!</Alert>}
      <DrafterBoard
        teams={teams}
        draftItems={props.draftItems}
        setDraftItems={props.setDraftItems}
        unclaimedRsnSet={props.unclaimedRsnSet}
      />
      <DrafterActions
        anyTeamHasPlayers={props.anyTeamHasPlayers}
        showSubmitButton={props.showSubmitButton}
        submitTeamsDisabled={props.submitTeamsDisabled}
        submitTeamsLabel={props.submitTeamsLabel}
        submitting={props.submitting}
        submitDraft={props.submitDraft}
        resetDraft={props.resetDraft}
      />
    </Box>
  );
}
