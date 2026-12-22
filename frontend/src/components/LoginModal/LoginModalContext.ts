import { createContext } from 'react';
import type { LoginModalContextValue } from './loginModalTypes';

export const LoginModalContext = createContext<LoginModalContextValue | undefined>(undefined);
