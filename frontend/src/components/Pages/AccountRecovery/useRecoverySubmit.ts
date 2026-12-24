import { useEffect, useRef, useState, type FormEvent } from 'react';
import { clearSessionMarker } from '../../../utils/authSession';
import type { JsonValue } from '../../../utils/JsonValue';
import { callRecovery } from './callRecovery';
import { validateNewPassword } from './validateNewPassword';
import type { RecoveryForm } from './useRecoveryForm';
import { RECOVERY_FIELD_IDS, type InvalidField, type RecoveryState } from './recoveryTypes';

interface SubmitOptions {
  state: RecoveryState;
  token: string | null;
  form: RecoveryForm;
  setState: (state: RecoveryState) => void;
  setError: (message: string) => void;
  setInvalidField: (field: InvalidField | null) => void;
}

interface RecoverySubmit {
  busy: boolean;
  submit: (event: FormEvent) => Promise<void>;
}

export function useRecoverySubmit(options: SubmitOptions): RecoverySubmit {
  const { state, token, form, setState, setError, setInvalidField } = options;
  const [busy, setBusy] = useState(false);
  const focusedBeforeSubmit = useRef<HTMLElement | null>(null);

  // The form disables its controls while a request is in flight, and browsers
  // drop focus to the page when the focused control is disabled. Hand focus back
  // once the controls are enabled again so a retry by keyboard keeps its place.
  // A control that left the page (the form was replaced by a result) is skipped.
  useEffect(() => {
    if (busy) return;
    const target = focusedBeforeSubmit.current;
    focusedBeforeSubmit.current = null;
    if (target?.isConnected && document.activeElement === document.body) target.focus();
  }, [busy]);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setError('');
    setInvalidField(null);
    const isReset = state === 'ready';
    const problem = isReset ? validateNewPassword(form.password, form.confirmation) : null;
    if (problem) {
      setError(problem.message);
      setInvalidField(problem.field);
      // Send keyboard and screen reader users to the field that needs fixing.
      document.getElementById(RECOVERY_FIELD_IDS[problem.field])?.focus();
      return;
    }
    focusedBeforeSubmit.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setBusy(true);
    try {
      const body: JsonValue = isReset ? { token, password: form.password } : { email: form.email };
      const value = await callRecovery(isReset ? 'consume' : 'request', body);
      if (value === 'complete') {
        clearSessionMarker();
        form.resetPasswords();
        // Let the existing auth provider drop any cached user without opening a login modal.
        window.dispatchEvent(new CustomEvent('auth:role-stale'));
      }
      setState(value);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Recovery is unavailable. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return { busy, submit };
}
