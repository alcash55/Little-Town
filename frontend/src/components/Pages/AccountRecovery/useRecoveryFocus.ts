import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { RecoveryState } from './recoveryTypes';

interface RecoveryFocus {
  /** Wraps the result message so focus lands on it when the form goes away. */
  outcomeRef: RefObject<HTMLDivElement | null>;
  formRef: RefObject<HTMLDivElement | null>;
  /** Focus the first form field once the form is on the page again. */
  focusFormNext: () => void;
}

/**
 * Keeps keyboard focus on the page when the form is swapped for a result or
 * back. Without it the focused button or field is removed and focus falls to
 * the top of the document, behind the navigation.
 */
export function useRecoveryFocus(state: RecoveryState, showForm: boolean): RecoveryFocus {
  const outcomeRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const wantsForm = useRef(false);

  useEffect(() => {
    if (showForm) {
      if (!wantsForm.current) return;
      wantsForm.current = false;
      formRef.current?.querySelector('input')?.focus();
    } else if (state !== 'checking') {
      outcomeRef.current?.focus();
    }
  }, [state, showForm]);

  const focusFormNext = useCallback(() => {
    wantsForm.current = true;
  }, []);

  return { outcomeRef, formRef, focusFormNext };
}
