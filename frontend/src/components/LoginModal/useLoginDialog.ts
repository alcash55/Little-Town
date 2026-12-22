import { useCallback, useState } from 'react';
import { prefetchLoginModal } from './prefetchLoginModal';

export interface LoginDialog {
  isOpen: boolean;
  sessionExpired: boolean;
  openLogin: () => void;
  /** Closes the dialog and drops the expired-session notice. */
  dismiss: () => void;
  /** Opens the dialog with the expired-session notice. */
  showExpired: () => void;
  clearExpired: (expired: boolean) => void;
}

export function useLoginDialog(): LoginDialog {
  const [isOpen, setIsOpen] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  const openLogin = useCallback(() => {
    prefetchLoginModal();
    setSessionExpired(false);
    setIsOpen(true);
  }, []);

  const dismiss = useCallback(() => {
    setIsOpen(false);
    setSessionExpired(false);
  }, []);

  const showExpired = useCallback(() => {
    setSessionExpired(true);
    prefetchLoginModal();
    setIsOpen(true);
  }, []);

  return {
    isOpen,
    sessionExpired,
    openLogin,
    dismiss,
    showExpired,
    clearExpired: setSessionExpired,
  };
}
