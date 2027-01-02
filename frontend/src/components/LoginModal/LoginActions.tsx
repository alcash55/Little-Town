import { Box, Button, CircularProgress } from '@mui/material';
import { busyButtonProps } from '../../utils/formA11y';

interface LoginActionsProps {
  isSubmitting: boolean;
  onCancel: () => void;
}

export function LoginActions({ isSubmitting, onCancel }: LoginActionsProps): React.JSX.Element {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 1 }}>
      <Button onClick={onCancel} color="inherit" disabled={isSubmitting}>
        Cancel
      </Button>
      <Button
        type="submit"
        variant="contained"
        {...busyButtonProps(isSubmitting)}
        startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
        sx={{ minWidth: 90 }}
      >
        {isSubmitting ? 'Logging in…' : 'Login'}
      </Button>
    </Box>
  );
}
