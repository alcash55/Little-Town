import { useEffect, useState } from 'react';
import { callRecovery, RecoveryRateLimitError } from './callRecovery';
import type { RecoveryState } from './recoveryTypes';

function readHashToken(): string | null {
  return new URLSearchParams(window.location.hash.slice(1)).get('token');
}

interface RecoveryLink {
  token: string | null;
}

/**
 * Keeps the secret in memory only and removes it from the address bar
 * immediately. Refreshing the page requires opening the original link again.
 * A later hash change (the user opens another link in this tab) replaces it.
 */
export function useRecoveryLink(onNewLink: () => void): RecoveryLink {
  const [link, setLink] = useState<RecoveryLink>(() => ({ token: readHashToken() }));

  useEffect(() => {
    const openLink = () => {
      const nextToken = readHashToken();
      if (!nextToken) return;
      setLink({ token: nextToken });
      onNewLink();
    };
    window.addEventListener('hashchange', openLink);
    return () => window.removeEventListener('hashchange', openLink);
  }, [onNewLink]);

  return link;
}

interface StatusOptions {
  /** Raise to ask again about the same link. */
  attempt: number;
  onState: (state: RecoveryState) => void;
  onError: (message: string) => void;
}

/**
 * Scrubs the token from the URL, then asks the server what state the link is in.
 * Raising `attempt` asks again with the token still held in memory.
 */
export function useRecoveryStatus(link: RecoveryLink, options: StatusOptions): void {
  const { token } = link;
  const { attempt, onState, onError } = options;
  useEffect(() => {
    window.history.replaceState(window.history.state, '', window.location.pathname);
    if (!token) return;
    let active = true;
    callRecovery('status', { token })
      .then((value) => {
        if (active) onState(value);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        onError(
          cause instanceof RecoveryRateLimitError
            ? cause.message
            : 'Could not check this link. Try again, or open the original link from your email.',
        );
      });
    return () => {
      active = false;
    };
  }, [link, token, attempt, onState, onError]);
}
