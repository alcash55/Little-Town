import { Box, Dialog, DialogContent } from '@mui/material';
import type { Theme } from '@mui/material';
import { appColors } from '../../layout/Theme';
import { useOnboardingProfile } from './useOnboardingProfile';
import { useRsnConfirmation } from './useRsnConfirmation';
import type { OnboardingStatus } from './OnboardingStatus';
import { useWizardSteps } from './useWizardSteps';
import { WizardActions } from './WizardActions';
import { WizardStepContent } from './WizardStepContent';
import { WizardSkipHint } from './WizardSkipHint';
import { WizardStepper } from './WizardStepper';
import { WizardTitle } from './WizardTitle';

interface Props {
  open: boolean;
  onFinish: (status: OnboardingStatus) => void;
}

const TITLE_ID = 'onboarding-wizard-title';
const SKIP_HINT_ID = 'onboarding-wizard-skip-hint';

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

const OnboardingWizard = ({ open, onFinish }: Props): React.JSX.Element => {
  // Only fetches while the wizard is actually open.
  const rsn = useRsnConfirmation();
  const profile = useOnboardingProfile(open, rsn.status === 'valid' ? rsn.selected : null);
  const steps = useWizardSteps({ rsnConfirmed: rsn.confirmed, onFinish });

  return (
    <Dialog
      open={open}
      onClose={steps.handleSkip}
      maxWidth="sm"
      fullWidth
      disableScrollLock
      aria-labelledby={TITLE_ID}
      aria-describedby={steps.isLastStep ? undefined : SKIP_HINT_ID}
      slotProps={dialogSlotProps}
    >
      <WizardTitle id={TITLE_ID} />

      {/* Scrolls on small screens, so it has to be reachable by keyboard. */}
      <DialogContent tabIndex={0} role="group" aria-labelledby={TITLE_ID}>
        <WizardStepper activeStep={steps.activeStep} />
        <Box sx={{ minHeight: 220 }}>
          <WizardStepContent
            activeStep={steps.activeStep}
            profile={profile}
            rsn={rsn}
            onNavigateAway={steps.handleNavigateAway}
          />
        </Box>
        {!steps.isLastStep && <WizardSkipHint id={SKIP_HINT_ID} />}
      </DialogContent>

      <WizardActions
        activeStep={steps.activeStep}
        isLastStep={steps.isLastStep}
        nextDisabled={steps.nextDisabled}
        onBack={steps.handleBack}
        onNext={steps.handleNext}
        onSkip={steps.handleSkip}
      />
    </Dialog>
  );
};

export default OnboardingWizard;
