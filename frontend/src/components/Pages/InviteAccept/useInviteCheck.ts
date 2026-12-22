import { useEffect, useState } from 'react';
import { checkInvite, type CheckResult } from './inviteApi';

interface Settled {
  key: string;
  result: CheckResult;
}

export interface InviteCheck {
  /** Null while the lookup for the current token and attempt is in flight. */
  result: CheckResult | null;
  retry: () => void;
}

/**
 * Looks the token up on load and again after `retry`. Loading is derived from
 * the settled key not matching the current one, so no effect resets state.
 */
export function useInviteCheck(token: string | undefined): InviteCheck {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled | null>(null);
  const key = `${token ?? ''}:${attempt}`;

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    void checkInvite(token).then((result) => {
      if (active) setSettled({ key, result });
    });
    return () => {
      active = false;
    };
  }, [token, key]);

  if (!token) return { result: { kind: 'invalid', reason: 'unknown' }, retry: () => undefined };
  const result = settled?.key === key ? settled.result : null;
  return { result, retry: () => setAttempt((n) => n + 1) };
}
