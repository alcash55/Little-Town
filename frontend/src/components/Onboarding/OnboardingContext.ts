import { createContext } from 'react';

export interface OnboardingContextValue {
  open: boolean;
  /** Re-opens the wizard on demand, the "Show intro" affordance. */
  showIntro: () => void;
  /** Only meaningful for a signed-in user (the wizard is keyed by user id), gates whether "Show intro" renders. */
  canShowIntro: boolean;
}

export const OnboardingContext = createContext<OnboardingContextValue | undefined>(undefined);
