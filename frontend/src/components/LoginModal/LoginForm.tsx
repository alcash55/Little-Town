import { useState, FormEvent } from 'react';
import { Box, Button, Typography } from '@mui/material';
import type { LoginCredentials } from './loginModalTypes';
import { LoginActions } from './LoginActions';
import { PasswordField } from './PasswordField';
import { RememberMeCheckbox } from './RememberMeCheckbox';
import { SessionExpiredAlert } from './SessionExpiredAlert';
import { UsernameField } from './UsernameField';

interface LoginFormProps {
  onClose: () => void;
  isSubmitting: boolean;
  errorMessage?: string | null;
  sessionExpired?: boolean;
  savedUsername: string;
  rememberMe: boolean;
  onSubmit?: (credentials: LoginCredentials) => void | Promise<void>;
}

const ERROR_ID = 'login-error';

const forgotPasswordSx = {
  alignSelf: 'flex-start',
  color: 'rgba(255,255,255,0.9)',
  textTransform: 'none',
  textDecoration: 'underline',
  '&:hover': { color: 'white', textDecoration: 'underline' },
  '&:focus-visible': { outline: '2px solid white', outlineOffset: 2 },
};

export function LoginForm({
  onClose,
  isSubmitting,
  errorMessage,
  sessionExpired,
  savedUsername,
  rememberMe: initialRememberMe,
  onSubmit,
}: LoginFormProps): React.JSX.Element {
  const [username, setUsername] = useState(savedUsername);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(initialRememberMe);
  const errorId = errorMessage ? ERROR_ID : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (onSubmit) await onSubmit({ username, password, rememberMe });
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
    >
      {sessionExpired && <SessionExpiredAlert />}
      <Typography variant="body1">Enter your credentials</Typography>
      <UsernameField
        value={username}
        onChange={setUsername}
        errorId={errorId}
        invalid={Boolean(errorMessage) && !username}
      />
      <PasswordField
        value={password}
        onChange={setPassword}
        errorId={errorId}
        invalid={Boolean(errorMessage) && !password}
      />
      <Button href="/recover" onClick={onClose} sx={forgotPasswordSx}>
        Forgot your password?
      </Button>
      <RememberMeCheckbox checked={rememberMe} onChange={setRememberMe} />
      {errorMessage ? (
        // error.light: the default red is 4.2:1 on the dialog surface, under the 4.5:1 text needs.
        <Typography id={ERROR_ID} role="alert" variant="caption" sx={{ color: 'error.light' }}>
          {errorMessage}
        </Typography>
      ) : null}
      <LoginActions isSubmitting={isSubmitting} onCancel={onClose} />
    </Box>
  );
}
