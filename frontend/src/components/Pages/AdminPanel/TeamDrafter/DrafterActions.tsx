import type { ReactElement } from 'react';
import { Box, Button, CircularProgress } from '@mui/material';
import { outlinedButtonSx } from './teamDrafterStyles';

export interface DrafterActionsProps {
  anyTeamHasPlayers: boolean;
  showSubmitButton: boolean;
  submitTeamsDisabled: boolean;
  submitTeamsLabel: string;
  submitting: boolean;
  submitDraft: () => void;
  resetDraft: () => void;
}

const buttonSx = { minWidth: 140, width: { xs: 'auto', sm: 180 }, ...outlinedButtonSx };

export function DrafterActions(props: DrafterActionsProps): ReactElement {
  const { anyTeamHasPlayers, showSubmitButton, submitting, submitDraft, resetDraft } = props;
  return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-start', gap: 2, pt: 2, flexWrap: 'wrap' }}>
      {showSubmitButton && (
        <Button
          variant="outlined"
          color="success"
          disabled={props.submitTeamsDisabled}
          startIcon={submitting ? <CircularProgress size={16} /> : undefined}
          onClick={submitDraft}
          sx={buttonSx}
        >
          {submitting ? 'Saving…' : props.submitTeamsLabel}
        </Button>
      )}
      {anyTeamHasPlayers && (
        <Button
          variant="outlined"
          color="error"
          disabled={submitting}
          onClick={resetDraft}
          sx={buttonSx}
        >
          Reset Teams
        </Button>
      )}
    </Box>
  );
}
