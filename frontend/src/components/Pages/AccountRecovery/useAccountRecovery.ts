import { useCallback, useState, type FormEvent } from 'react';
import { useRecoveryForm, type RecoveryForm } from './useRecoveryForm';
import { useRecoveryLink, useRecoveryStatus } from './useRecoveryLink';
import { useRecoverySubmit } from './useRecoverySubmit';
import type { RecoveryState } from './recoveryTypes';

interface AccountRecoveryModel {
  state: RecoveryState;
  error: string;
  busy: boolean;
  form: RecoveryForm;
  submit: (event: FormEvent) => Promise<void>;
  requestNewLink: () => void;
}

export function useAccountRecovery(): AccountRecoveryModel {
  const form = useRecoveryForm();
  const { resetPasswords } = form;
  const [error, setError] = useState('');
  const [state, setState] = useState<RecoveryState>(() =>
    new URLSearchParams(window.location.hash.slice(1)).get('token') ? 'checking' : 'request',
  );

  const onNewLink = useCallback(() => {
    setState('checking');
    setError('');
    resetPasswords();
  }, [resetPasswords]);
  const link = useRecoveryLink(onNewLink);
  useRecoveryStatus(link, { onState: setState, onError: setError });

  const { busy, submit } = useRecoverySubmit({
    state,
    token: link.token,
    form,
    setState,
    setError,
  });
  const requestNewLink = useCallback(() => {
    setState('request');
    setError('');
  }, []);

  return { state, error, busy, form, submit, requestNewLink };
}
