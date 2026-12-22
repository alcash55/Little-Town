import type { Theme } from '@mui/material';
import { Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import { LoginForm } from './LoginForm';
import type { LoginCredentials } from './loginModalTypes';

interface Props {
  open: boolean;
  onClose: () => void;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  sessionExpired?: boolean;
  savedUsername?: string;
  rememberMe?: boolean;
  onSubmit?: (credentials: LoginCredentials) => void | Promise<void>;
}

const dialogSlotProps = {
  backdrop: {
    sx: { backgroundColor: 'rgba(0,0,0,0.7)' },
  },
  paper: {
    sx: (theme: Theme) => ({
      bgcolor: theme.palette.secondary.main,
      border: `1px solid ${theme.palette.primary.main}`,
      color: 'white',
      borderRadius: 2,
      boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
    }),
  },
};

const LoginModal = ({
  open,
  onClose,
  isSubmitting = false,
  errorMessage,
  sessionExpired,
  savedUsername = '',
  rememberMe: initialRememberMe = false,
  onSubmit,
}: Props): React.JSX.Element => {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      disableScrollLock
      keepMounted
      slotProps={dialogSlotProps}
    >
      <DialogTitle>
        {/* DialogTitle already wraps its children in its own <h2> (an
            internal Typography variant="h6" component="h2"). Nesting a
            second variant="h6" Typography here, which defaults to an
            <h6> element, inside that <h2> is invalid HTML and triggers
            React's validateDOMNesting warning. component="span" keeps the
            h6 look without emitting a second heading element (same fix as
            OnboardingWizard.tsx). */}
        <Typography variant="h6" component="span" color="white">
          Login
        </Typography>
      </DialogTitle>
      <DialogContent>
        <LoginForm
          onClose={onClose}
          isSubmitting={isSubmitting}
          errorMessage={errorMessage}
          sessionExpired={sessionExpired}
          savedUsername={savedUsername}
          rememberMe={initialRememberMe}
          onSubmit={onSubmit}
        />
      </DialogContent>
      <DialogActions />
    </Dialog>
  );
};

export default LoginModal;
