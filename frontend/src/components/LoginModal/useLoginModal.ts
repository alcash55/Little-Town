import { useContext } from 'react';
import { LoginModalContext } from './LoginModalContext';
import type { LoginModalContextValue } from './loginModalTypes';

export type { User } from './loginModalTypes';

export function useLoginModal(): LoginModalContextValue {
  const ctx = useContext(LoginModalContext);
  if (!ctx) {
    throw new Error('useLoginModal must be used within a LoginModalProvider');
  }
  return ctx;
}
