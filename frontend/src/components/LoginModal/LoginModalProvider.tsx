import { useCallback, useMemo } from 'react';
import { LoginModalContext } from './LoginModalContext';
import { LoginModalHost } from './LoginModalHost';
import { prefetchLoginModal } from './prefetchLoginModal';
import type { LoginModalContextValue, User } from './loginModalTypes';
import { useCredentialLogin } from './useCredentialLogin';
import { useLoginDialog } from './useLoginDialog';
import { useSessionLifecycle } from './useSessionLifecycle';

export function LoginModalProvider({ children }: React.PropsWithChildren): React.JSX.Element {
  const dialog = useLoginDialog();
  const session = useSessionLifecycle(dialog);
  const credentials = useCredentialLogin(session.completeLogin);
  const { dismiss } = dialog;
  const { clearError } = credentials;
  const { completeSession: applySession } = session;

  const closeLogin = useCallback(() => {
    dismiss();
    clearError();
  }, [dismiss, clearError]);

  const completeSession = useCallback(
    (next: { user: User }) => {
      applySession(next);
      clearError();
    },
    [applySession, clearError],
  );

  const value = useMemo<LoginModalContextValue>(
    () => ({
      openLogin: dialog.openLogin,
      closeLogin,
      prefetchLoginModal,
      isOpen: dialog.isOpen,
      isSubmitting: credentials.isSubmitting,
      errorMessage: credentials.errorMessage,
      loginWithCredentials: credentials.loginWithCredentials,
      completeSession,
      user: session.user,
      logout: session.logout,
      authReady: session.authReady,
    }),
    [dialog.openLogin, dialog.isOpen, closeLogin, credentials, completeSession, session],
  );

  return (
    <LoginModalContext.Provider value={value}>
      {children}
      <LoginModalHost
        isOpen={dialog.isOpen}
        isSubmitting={credentials.isSubmitting}
        errorMessage={credentials.errorMessage}
        sessionExpired={dialog.sessionExpired}
        savedUsername={credentials.savedUsername}
        rememberMe={credentials.rememberMe}
        onClose={closeLogin}
        onSubmit={credentials.loginWithCredentials}
      />
    </LoginModalContext.Provider>
  );
}
