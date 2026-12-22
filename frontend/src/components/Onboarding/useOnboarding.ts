import { useContext } from 'react';
import { OnboardingContext, type OnboardingContextValue } from './OnboardingContext';

export function useOnboarding(): OnboardingContextValue {
  const ctx = useContext(OnboardingContext);
  if (!ctx) {
    throw new Error('useOnboarding must be used within an OnboardingProvider');
  }
  return ctx;
}
