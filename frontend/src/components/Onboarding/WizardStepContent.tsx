import type { OnboardingProfile } from './useOnboardingProfile';
import type { RsnConfirmation } from './useRsnConfirmation';
import WelcomeStep from './steps/WelcomeStep';
import RsnStep from './steps/RsnStep';
import TeamStep from './steps/TeamStep';
import ResourcesStep from './steps/ResourcesStep';
import { RESOURCES_STEP_INDEX, RSN_STEP_INDEX, TEAM_STEP_INDEX } from './wizardSteps';

interface WizardStepContentProps {
  activeStep: number;
  profile: OnboardingProfile;
  rsn: RsnConfirmation;
  onNavigateAway: () => void;
}

export function WizardStepContent({
  activeStep,
  profile,
  rsn,
  onNavigateAway,
}: WizardStepContentProps): React.JSX.Element | null {
  switch (activeStep) {
    case RSN_STEP_INDEX:
      return <RsnStep profile={profile} rsn={rsn} />;
    case TEAM_STEP_INDEX:
      return <TeamStep profile={profile} onNavigateAway={onNavigateAway} />;
    case RESOURCES_STEP_INDEX:
      return <ResourcesStep onNavigateAway={onNavigateAway} />;
    default:
      return activeStep === 0 ? <WelcomeStep /> : null;
  }
}
