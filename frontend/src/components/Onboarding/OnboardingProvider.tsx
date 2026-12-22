import { lazy, Suspense, useMemo, type PropsWithChildren } from 'react';
import { useLocation } from 'react-router-dom';
import { useLoginModal } from '../LoginModal/useLoginModal';
import { OnboardingContext, type OnboardingContextValue } from './OnboardingContext';
import { useOnboardingGate } from './useOnboardingGate';

// Lazy: only ever mounted for a signed-in user on their first visit (or via
// "Show intro"), so its weight (Stepper + 4 step components) shouldn't be
// part of the app shell chunk every visitor, including anonymous ones,
// downloads on first paint.
const OnboardingWizard = lazy(() => import('./OnboardingWizard'));

export function OnboardingProvider({ children }: PropsWithChildren): React.JSX.Element {
  const { user, authReady } = useLoginModal();
  const { pathname } = useLocation();
  const { openReason, showIntro, finish } = useOnboardingGate({
    user,
    authReady,
    isAdminRoute: pathname.startsWith('/AdminPanel'),
  });
  const open = openReason !== null;
  const dismissable = openReason === 'manual';
  const canShowIntro = !!user;

  const value = useMemo<OnboardingContextValue>(
    () => ({ open, showIntro, canShowIntro, dismissable }),
    [open, showIntro, canShowIntro, dismissable],
  );

  return (
    <OnboardingContext.Provider value={value}>
      {children}
      {open && (
        // fallback={null}: the wizard is a Dialog, not a page, so there is
        // nothing sensible to render as a skeleton for a dialog that hasn't
        // opened yet.
        <Suspense fallback={null}>
          <OnboardingWizard open={open} dismissable={dismissable} onFinish={finish} />
        </Suspense>
      )}
    </OnboardingContext.Provider>
  );
}
