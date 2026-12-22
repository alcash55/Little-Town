import { useState } from 'react';
import { useParams } from 'react-router-dom';
import type { CheckState, InvalidReason, InviteRole } from './inviteTypes';
import { useInviteCheck } from './useInviteCheck';
import { useInviteSubmit, type InviteSubmit } from './useInviteSubmit';

export type { CheckState, InvalidReason, InviteRole } from './inviteTypes';

export interface InviteAcceptState extends InviteSubmit {
  checkState: CheckState;
  reason: InvalidReason | null;
  role: InviteRole | null;
  retryCheck: () => void;
}

/**
 * Drives /invite/:token: validates the token on load, then submits the
 * accept form. A 404/410 from the accept call (the token went bad between
 * load and submit) re-renders the same invalid-state UI the initial GET would
 * have shown, rather than a generic form error.
 */
export function useInviteAccept(): InviteAcceptState {
  const { token } = useParams<{ token: string }>();
  const { result, retry } = useInviteCheck(token);
  const [deadReason, setDeadReason] = useState<InvalidReason | null>(null);
  const submit = useInviteSubmit({ token, onDead: setDeadReason });

  const base = { ...submit, retryCheck: retry };
  if (deadReason) return { ...base, checkState: 'invalid', reason: deadReason, role: null };
  if (!result) return { ...base, checkState: 'checking', reason: null, role: null };
  if (result.kind === 'failed') {
    return { ...base, checkState: 'checkFailed', reason: null, role: null };
  }
  if (result.kind === 'invalid') {
    return { ...base, checkState: 'invalid', reason: result.reason, role: null };
  }
  return { ...base, checkState: 'valid', reason: null, role: result.role };
}
