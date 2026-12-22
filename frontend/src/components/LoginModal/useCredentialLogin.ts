import { useCallback, useState } from 'react';
import { requestLogin } from './requestLogin';
import type { LoginCredentials, LoginData } from './loginModalTypes';

const REMEMBERED_USERNAME_KEY = 'rememberedUsername';

interface CredentialLogin {
  isSubmitting: boolean;
  errorMessage: string | null;
  clearError: () => void;
  savedUsername: string;
  rememberMe: boolean;
  loginWithCredentials: (credentials: LoginCredentials) => Promise<void>;
}

function useRememberedUsername(): {
  savedUsername: string;
  rememberMe: boolean;
  remember: (username: string, rememberMe: boolean) => void;
} {
  const [savedUsername, setSavedUsername] = useState(
    () => localStorage.getItem(REMEMBERED_USERNAME_KEY) ?? '',
  );
  const [rememberMe, setRememberMe] = useState(
    () => !!localStorage.getItem(REMEMBERED_USERNAME_KEY),
  );

  const remember = useCallback((username: string, shouldRemember: boolean) => {
    if (shouldRemember) {
      localStorage.setItem(REMEMBERED_USERNAME_KEY, username);
    } else {
      localStorage.removeItem(REMEMBERED_USERNAME_KEY);
    }
    setSavedUsername(shouldRemember ? username : '');
    setRememberMe(shouldRemember);
  }, []);

  return { savedUsername, rememberMe, remember };
}

export function useCredentialLogin(onLoggedIn: (data: LoginData) => void): CredentialLogin {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { savedUsername, rememberMe, remember } = useRememberedUsername();

  const loginWithCredentials = useCallback(
    async (credentials: LoginCredentials) => {
      const { username, password } = credentials;
      remember(username, credentials.rememberMe);

      setErrorMessage(null);
      if (!username || !password) {
        setErrorMessage('Please enter both username and password.');
        return;
      }

      try {
        setIsSubmitting(true);
        onLoggedIn(await requestLogin(username, password));
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'Login failed. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
    },
    [onLoggedIn, remember],
  );

  const clearError = useCallback(() => setErrorMessage(null), []);

  return {
    isSubmitting,
    errorMessage,
    clearError,
    savedUsername,
    rememberMe,
    loginWithCredentials,
  };
}
