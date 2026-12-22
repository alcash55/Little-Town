import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLoginModal } from '../../LoginModal/useLoginModal';
import { acceptInvite } from './inviteApi';
import type { InvalidReason, InviteSubmission } from './inviteTypes';

interface UseInviteSubmitOptions {
  token: string | undefined;
  onDead: (reason: InvalidReason) => void;
}

export interface InviteSubmit {
  submitting: boolean;
  formError: string | null;
  submit: (submission: InviteSubmission) => Promise<void>;
}

export function useInviteSubmit({ token, onDead }: UseInviteSubmitOptions): InviteSubmit {
  const navigate = useNavigate();
  const { completeSession } = useLoginModal();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function submit(submission: InviteSubmission): Promise<void> {
    if (!token) return;
    setFormError(null);
    setSubmitting(true);
    const result = await acceptInvite(token, submission);
    setSubmitting(false);
    if (result.kind === 'dead') onDead(result.reason);
    if (result.kind === 'rejected') setFormError(result.message);
    if (result.kind !== 'accepted') return;
    completeSession({ user: result.user });
    // Land straight in the app: OnboardingProvider auto-opens its welcome
    // wizard on a first authenticated visit, and a second confirmation screen
    // here would collide behind it as soon as `user` updates.
    void navigate('/');
  }

  return { submitting, formError, submit };
}
