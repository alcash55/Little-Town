import { Step, StepLabel, Stepper } from '@mui/material';
import { appColors } from '../../layout/Theme';
import { STEP_LABELS } from './wizardSteps';

interface WizardStepperProps {
  activeStep: number;
}

export function WizardStepper({ activeStep }: WizardStepperProps): React.JSX.Element {
  return (
    <Stepper
      activeStep={activeStep}
      alternativeLabel
      sx={{
        mb: 3,
        '& .MuiStepLabel-label': { color: appColors.textSecondary },
        '& .MuiStepLabel-label.Mui-active': { color: appColors.textPrimary },
        '& .MuiStepLabel-label.Mui-completed': { color: appColors.textSecondary },
        '& .MuiStepIcon-root': { color: appColors.subtleBorder },
        '& .MuiStepIcon-root.Mui-active': { color: appColors.accent },
        '& .MuiStepIcon-root.Mui-completed': { color: appColors.accent },
      }}
    >
      {STEP_LABELS.map((label) => (
        <Step key={label}>
          <StepLabel>{label}</StepLabel>
        </Step>
      ))}
    </Stepper>
  );
}
