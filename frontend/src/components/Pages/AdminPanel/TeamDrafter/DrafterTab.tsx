import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import { Alert, Box, CircularProgress, Stack } from '@mui/material';
import { appColors } from '../../../../layout/Theme/appColors';
import { DrafterActions, type DrafterActionsProps } from './DrafterActions';
import { DrafterBoard, type DrafterBoardProps } from './DrafterBoard';
import { RosterErrorAlert } from './RosterErrorAlert';
import type { RosterLoadState } from './useRosterLoad';

interface ResultProps extends Omit<RosterLoadState, 'loadingBingo'> {
  submitting: boolean;
  submitError: string | null;
  submitSuccess: boolean;
}

export type DrafterTabProps = DrafterBoardProps &
  DrafterActionsProps &
  ResultProps & {
    poolIsEmpty: boolean;
    loadingBingo: boolean;
    hasBingo: boolean;
    bingoError: string | null;
  };

/**
 * Submit and Reset sit below the board, so on a phone their result appears off
 * screen. Scrolls to it without moving focus; the alerts announce themselves.
 */
function useShowResult(props: ResultProps): RefObject<HTMLDivElement | null> {
  const { submitting, submitError, playersError } = props;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!submitting && ref.current?.childElementCount) {
      ref.current.scrollIntoView({ block: 'nearest' });
    }
  }, [submitting, submitError, playersError]);
  return ref;
}

function DrafterResult(props: ResultProps): ReactElement {
  const { submitError, submitSuccess, playersError } = props;
  const ref = useShowResult(props);
  return (
    <Stack ref={ref} spacing={2} sx={{ '&:empty': { display: 'none' } }}>
      {playersError && (
        <RosterErrorAlert
          message={playersError}
          loading={props.loadingPlayers}
          onRetry={props.reloadPlayers}
        />
      )}
      {submitError && <Alert severity="error">{submitError}</Alert>}
      {submitSuccess && <Alert severity="success">Teams saved successfully!</Alert>}
    </Stack>
  );
}

/** What the tab shows when there are no teams to draft into. */
function NoTeams(props: DrafterTabProps): ReactElement {
  const error = props.bingoError ?? props.playersError;
  if (error) {
    return (
      <RosterErrorAlert
        message={error}
        loading={props.loadingPlayers}
        onRetry={props.reloadPlayers}
      />
    );
  }
  return (
    <Alert severity="info">
      {props.hasBingo
        ? 'No teams found for the active bingo. Set up teams in Bingo Details first.'
        : 'No bingo yet to draft teams for. Create one in Bingo Details, then come back.'}
    </Alert>
  );
}

export function DrafterTab(props: DrafterTabProps): ReactElement {
  const { loadingBingo, teams, captainRsns } = props;

  if (loadingBingo) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', pt: 6 }}>
        <CircularProgress sx={{ color: appColors.accent }} />
      </Box>
    );
  }

  if (teams.length === 0) return <NoTeams {...props} />;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
      <Alert severity="info">
        Drag players from the pool into a team. Move players between teams or reorder them.
        Keyboard: Space to pick up, arrow keys to move, Space to drop.
        {captainRsns.size > 0 &&
          ' Captains stay on their team. To move one, change their captain setting in Player Management.'}
      </Alert>
      <DrafterResult {...props} />
      <DrafterBoard
        teams={teams}
        draftItems={props.draftItems}
        setDraftItems={props.setDraftItems}
        savedDraftItems={props.savedDraftItems}
        captainRsns={captainRsns}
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
