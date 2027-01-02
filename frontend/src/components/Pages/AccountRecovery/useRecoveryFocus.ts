import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';
import type { RecoveryState } from './recoveryTypes';

interface RecoveryFocus {
  showForm: boolean;
  /** A result message replaces the form. */
  showOutcome: boolean;
  /** The link check failed and the page offers Check link again. */
  checkFailed: boolean;
  /** Wraps the result message so focus lands on it when the form goes away. */
  outcomeRef: RefObject<HTMLDivElement | null>;
  formRef: RefObject<HTMLDivElement | null>;
  /** The Check link again button. */
  recheckRef: RefObject<HTMLButtonElement | null>;
  /** Focus the first form field, or Check link again if the check fails, once the page settles. */
  focusFormNext: () => void;
}

/**
 * Keeps keyboard focus on the page when the form is swapped for a result or
 * back. Without it the focused button or field is removed and focus falls to
 * the top of the document, behind the navigation.
 */
export function useRecoveryFocus(state: RecoveryState, error: string): RecoveryFocus {
  const showForm = state === 'request' || state === 'ready';
  const checkFailed = state === 'checking' && Boolean(error);
  const outcomeRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const recheckRef = useRef<HTMLButtonElement>(null);
  const wantsForm = useRef(false);

  // A layout effect, so a press right after the button appears cannot reach
  // focusFormNext before the previous render's focus step has run.
  useLayoutEffect(() => {
    if (showForm) {
      if (!wantsForm.current) return;
      wantsForm.current = false;
      formRef.current?.querySelector('input')?.focus();
    } else if (checkFailed) {
      // A recheck that fails again swaps the pressed button for a new one while
      // the state stays 'checking', so only the failure itself brings us here.
      if (!wantsForm.current) return;
      wantsForm.current = false;
      recheckRef.current?.focus();
    } else if (state !== 'checking') {
      outcomeRef.current?.focus();
    }
  }, [state, showForm, checkFailed]);

  const focusFormNext = useCallback(() => {
    wantsForm.current = true;
  }, []);

  return {
    showForm,
    showOutcome: !showForm && state !== 'checking',
    checkFailed,
    outcomeRef,
    formRef,
    recheckRef,
    focusFormNext,
  };
}
