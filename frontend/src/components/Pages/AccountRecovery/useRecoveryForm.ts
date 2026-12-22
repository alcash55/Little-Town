import { useCallback, useState } from 'react';

export interface RecoveryForm {
  email: string;
  setEmail: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  confirmation: string;
  setConfirmation: (value: string) => void;
  showPassword: boolean;
  toggleShowPassword: () => void;
  showConfirmation: boolean;
  toggleShowConfirmation: () => void;
  /** Clears both secrets and hides them again. */
  resetPasswords: () => void;
}

export function useRecoveryForm(): RecoveryForm {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const resetPasswords = useCallback(() => {
    setPassword('');
    setConfirmation('');
    setShowPassword(false);
    setShowConfirmation(false);
  }, []);

  return {
    email,
    setEmail,
    password,
    setPassword,
    confirmation,
    setConfirmation,
    showPassword,
    toggleShowPassword: () => setShowPassword((visible) => !visible),
    showConfirmation,
    toggleShowConfirmation: () => setShowConfirmation((visible) => !visible),
    resetPasswords,
  };
}
