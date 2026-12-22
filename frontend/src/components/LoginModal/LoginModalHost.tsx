import { lazy, Suspense } from 'react';
import { LoadingContainer } from '../LoadingContainer/LoadingContainer';
import type { LoginCredentials } from './loginModalTypes';

// Lazy: the dialog chunk is fetched on first render, or earlier by prefetchLoginModal.
const LoginModalLazy = lazy(() => import('./LoginModal'));

interface LoginModalHostProps {
  isOpen: boolean;
  isSubmitting: boolean;
  errorMessage: string | null;
  sessionExpired: boolean;
  savedUsername: string;
  rememberMe: boolean;
  onClose: () => void;
  onSubmit: (credentials: LoginCredentials) => Promise<void>;
}

/** Renders the lazily loaded login dialog once it is open and its chunk has been requested. */
export function LoginModalHost({
  isOpen,
  onClose,
  ...modalProps
}: LoginModalHostProps): React.JSX.Element | null {
  if (!isOpen) return null;

  return (
    <Suspense fallback={<LoadingContainer loading={true} width={250} height={250} />}>
      <LoginModalLazy open={isOpen} onClose={onClose} {...modalProps} />
    </Suspense>
  );
}
