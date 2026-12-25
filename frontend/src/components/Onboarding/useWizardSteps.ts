import { useState } from 'react';
import type { OnboardingStatus } from './OnboardingStatus';
import { RSN_STEP_INDEX, STEP_LABELS } from './wizardSteps';

interface WizardStepsOptions {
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
  handleSkip: () => void;
}

/**
 * Step navigation for the wizard.
 *
 * Skip setup, Escape, a click outside and following a step's "go to X" link
 * all leave the same way: the wizard closes and is recorded as skipped, on a
 * first visit too. Nothing here is destructive and "Show intro" reopens it.
 * On the last step, following the link is finishing the tour, not leaving
 * early.
 */
export function useWizardSteps({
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
    onFinish('skipped');
  };

  const handleSkip = () => onFinish('skipped');

  return {
    activeStep,
    isLastStep,
    nextDisabled,
    handleNext,
    handleBack,
    handleNavigateAway,
    handleSkip,
  };
}
