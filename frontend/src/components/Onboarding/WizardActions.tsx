import { Box, Button, DialogActions } from '@mui/material';
import { appColors } from '../../layout/Theme';

interface WizardActionsProps {
  activeStep: number;
  isLastStep: boolean;
  nextDisabled: boolean;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
}

export function WizardActions({
  activeStep,
  isLastStep,
  nextDisabled,
  onBack,
  onNext,
  onSkip,
}: WizardActionsProps): React.JSX.Element {
  return (
    <DialogActions sx={{ px: 3, pb: 2.5, flexWrap: 'wrap', gap: 1 }}>
      {!isLastStep && (
        <Button onClick={onSkip} sx={{ color: appColors.textSecondary }}>
          Skip setup
        </Button>
      )}
      <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
        <Button
          onClick={onBack}
          disabled={activeStep === 0}
          sx={{ color: appColors.textSecondary }}
        >
          Back
        </Button>
        <Button
          onClick={onNext}
          disabled={nextDisabled}
          variant="contained"
          // Computed directly from `nextDisabled` rather than a
          // `&.Mui-disabled` CSS selector. Both work, but this reads
          // unambiguously next to the `disabled` prop above without
          // relying on MUI's disabled class landing in sync.
          sx={{
            bgcolor: nextDisabled ? appColors.subtleBorder : appColors.accent,
            color: nextDisabled ? appColors.mutedText : appColors.onAccent,
            '&:hover': {
              bgcolor: nextDisabled ? appColors.subtleBorder : appColors.accent,
              opacity: nextDisabled ? 1 : 0.85,
            },
          }}
        >
          {isLastStep ? 'Finish' : 'Next'}
        </Button>
      </Box>
    </DialogActions>
  );
}
