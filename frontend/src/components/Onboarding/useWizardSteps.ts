import { useState } from 'react';
import type { OnboardingStatus } from './OnboardingStatus';
import { RSN_STEP_INDEX, STEP_LABELS } from './wizardSteps';

interface WizardStepsOptions {
  dismissable: boolean;
  rsnConfirmed: boolean;
  onFinish: (status: OnboardingStatus) => void;
}

interface WizardSteps {
  activeStep: number;
  isLastStep: boolean;
  nextDisabled: boolean;
  handleNext: () => void;
  handleBack: () => void;
  handleNavigateAway: () => void;
  handleClose: () => void;
}

/**
 * Step navigation for the wizard.
 *
 * Clicking a step's "go to X" link mid-wizard closes it the same way
 * dismissing does, except on the last step: following the Resources
 * link there is functionally finishing the tour, not bailing early. On a
 * first-time (non-dismissable) run, an early "go to X" link still
 * navigates (nothing stops the user reading that page), but it no longer
 * closes/persists the wizard. Removing "Skip intro" would be cosmetic if
 * this stayed an equivalent escape hatch. The dialog is mounted above the
 * router outlet, so it simply stays open over the new page until the flow
 * is actually finished.
 *
 * Escape/backdrop click (MUI passes both through this same onClose, with
 * `reason` distinguishing them, irrelevant here since both are blocked
 * the same way). On a first-time run this is a no-op: the flow must be
 * completed once. Reopened via "Show intro", it counts the same as
 * walking away: nothing here is destructive, and it's reachable again any
 * time via "Show intro".
 */
export function useWizardSteps({
  dismissable,
  rsnConfirmed,
  onFinish,
}: WizardStepsOptions): WizardSteps {
  const [activeStep, setActiveStep] = useState(0);
  const isLastStep = activeStep === STEP_LABELS.length - 1;
  const nextDisabled = activeStep === RSN_STEP_INDEX && !rsnConfirmed;

  const handleNext = () => {
    if (nextDisabled) return;
    if (isLastStep) {
      onFinish('completed');
      return;
    }
    setActiveStep((s) => s + 1);
  };

  const handleBack = () => setActiveStep((s) => Math.max(0, s - 1));

  const handleNavigateAway = () => {
    if (isLastStep) {
      onFinish('completed');
      return;
    }
    if (dismissable) onFinish('skipped');
  };

  const handleClose = () => {
    if (dismissable) onFinish('skipped');
  };

  return {
    activeStep,
    isLastStep,
    nextDisabled,
    handleNext,
    handleBack,
    handleNavigateAway,
    handleClose,
  };
}
