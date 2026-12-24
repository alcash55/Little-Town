import { useCallback, useState, type FormEvent } from 'react';
import { useRecoveryForm, type RecoveryForm } from './useRecoveryForm';
import { useRecoveryLink, useRecoveryStatus } from './useRecoveryLink';
import { useRecoverySubmit } from './useRecoverySubmit';
import type { InvalidField, RecoveryState } from './recoveryTypes';

interface AccountRecoveryModel {
  state: RecoveryState;
  error: string;
  invalidField: InvalidField | null;
  busy: boolean;
  form: RecoveryForm;
  submit: (event: FormEvent) => Promise<void>;
  requestNewLink: () => void;
  /** Asks the server again about the link already held in memory. */
  recheckLink: () => void;
}

export function useAccountRecovery(): AccountRecoveryModel {
  const form = useRecoveryForm();
  const { resetPasswords } = form;
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState<InvalidField | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<RecoveryState>(() =>
    new URLSearchParams(window.location.hash.slice(1)).get('token') ? 'checking' : 'request',
  );

  const onNewLink = useCallback(() => {
    setState('checking');
    setError('');
    resetPasswords();
  }, [resetPasswords]);
  const link = useRecoveryLink(onNewLink);
  useRecoveryStatus(link, { attempt, onState: setState, onError: setError });

  const { busy, submit } = useRecoverySubmit({
    state,
    token: link.token,
    form,
    setState,
    setError,
    setInvalidField,
  });
  const requestNewLink = useCallback(() => {
    setState('request');
    setError('');
  }, []);

  const recheckLink = useCallback(() => {
    setError('');
    setAttempt((count) => count + 1);
  }, []);

  return { state, error, invalidField, busy, form, submit, requestNewLink, recheckLink };
}
