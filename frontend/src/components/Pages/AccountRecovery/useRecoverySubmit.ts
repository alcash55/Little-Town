import { useState, type FormEvent } from 'react';
import { clearSessionMarker } from '../../../utils/authSession';
import type { JsonValue } from '../../../utils/JsonValue';
import { callRecovery } from './callRecovery';
import { validateNewPassword } from './validateNewPassword';
import type { RecoveryForm } from './useRecoveryForm';
import type { RecoveryState } from './recoveryTypes';

interface SubmitOptions {
  state: RecoveryState;
  token: string | null;
  form: RecoveryForm;
  setState: (state: RecoveryState) => void;
  setError: (message: string) => void;
}

interface RecoverySubmit {
  busy: boolean;
  submit: (event: FormEvent) => Promise<void>;
}

export function useRecoverySubmit(options: SubmitOptions): RecoverySubmit {
  const { state, token, form, setState, setError } = options;
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setError('');
    const isReset = state === 'ready';
    const problem = isReset ? validateNewPassword(form.password, form.confirmation) : null;
    if (problem) {
      setError(problem);
      return;
    }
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
