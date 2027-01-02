import { useEffect, useRef } from 'react';
import type { OpenReason } from './useOnboardingGate';

/**
 * Gives focus a home when the wizard closes. The dialog already returns focus
 * to whatever opened it, but that element can be missing: a first visit opens
 * with nothing focused, and on mobile the menu holding "Show intro" closes as
 * the wizard opens. Without this, keyboard and screen reader users restart
 * from the top of the document (WCAG 2.4.3).
 */
export function useWizardFocusReturn(openReason: OpenReason | null): void {
  const previousReason = useRef(openReason);

  useEffect(() => {
    const closedFrom = previousReason.current;
    previousReason.current = openReason;
    if (!closedFrom || openReason) return;
    if (document.activeElement && document.activeElement !== document.body) return;

    const menuButton =
      closedFrom === 'manual'
        ? document.querySelector<HTMLElement>('[aria-controls="sidebar"]')
        : null;
    (menuButton ?? document.getElementById('main-content'))?.focus({ preventScroll: true });
  }, [openReason]);
}
