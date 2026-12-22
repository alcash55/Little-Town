import { clan } from '../../config/clan';
import { Box, Dialog, DialogContent, DialogTitle, Typography } from '@mui/material';
import type { Theme } from '@mui/material';
import { appColors } from '../../layout/Theme';
import { useOnboardingProfile } from './useOnboardingProfile';
import { useRsnConfirmation } from './useRsnConfirmation';
import type { OnboardingStatus } from './OnboardingStatus';
import { useWizardSteps } from './useWizardSteps';
import { WizardActions } from './WizardActions';
import { WizardStepContent } from './WizardStepContent';
import { WizardStepper } from './WizardStepper';

interface Props {
  open: boolean;
  /**
   * False on a first-time run: Escape/backdrop-close is disabled and the
   * flow must be completed once (TEAM-BRIEF.md Track A #1). True when
   * reopened via "Show intro".
   */
  dismissable: boolean;
  onFinish: (status: OnboardingStatus) => void;
}

const dialogSlotProps = {
  backdrop: { sx: { backgroundColor: 'rgba(0,0,0,0.7)' } },
  paper: {
    sx: (theme: Theme) => ({
      bgcolor: theme.palette.secondary.main,
      border: `1px solid ${theme.palette.primary.main}`,
      color: appColors.textPrimary,
      borderRadius: 2,
      boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
    }),
  },
};

const OnboardingWizard = ({ open, dismissable, onFinish }: Props): React.JSX.Element => {
  // Only fetches while the wizard is actually open.
  const rsn = useRsnConfirmation();
  const profile = useOnboardingProfile(open, rsn.status === 'valid' ? rsn.selected : null);
  const steps = useWizardSteps({ dismissable, rsnConfirmed: rsn.confirmed, onFinish });

  return (
    <Dialog
      open={open}
      onClose={steps.handleClose}
      maxWidth="sm"
      fullWidth
      disableScrollLock
      aria-labelledby="onboarding-wizard-title"
      slotProps={dialogSlotProps}
    >
      <DialogTitle id="onboarding-wizard-title">
        {/* DialogTitle already wraps its children in its own <h2> (an
            internal Typography variant="h6" component="h2"). Nesting a
            second variant="h6" Typography here, which defaults to an
            <h6> element, inside that <h2> is invalid HTML and triggers
            React's validateDOMNesting warning. component="span" keeps the
            h6 look (font size/weight/color from the variant's styles)
            without emitting a second heading element. */}
        <Typography variant="h6" component="span" sx={{ color: appColors.textPrimary }}>
          Welcome to {clan.name} Bingo
        </Typography>
      </DialogTitle>

      <DialogContent>
        <WizardStepper activeStep={steps.activeStep} />
        <Box sx={{ minHeight: 220 }}>
          <WizardStepContent
            activeStep={steps.activeStep}
            profile={profile}
            rsn={rsn}
            onNavigateAway={steps.handleNavigateAway}
          />
        </Box>
      </DialogContent>

      <WizardActions
        activeStep={steps.activeStep}
        isLastStep={steps.isLastStep}
        nextDisabled={steps.nextDisabled}
        onBack={steps.handleBack}
        onNext={steps.handleNext}
      />
    </Dialog>
  );
};

export default OnboardingWizard;
