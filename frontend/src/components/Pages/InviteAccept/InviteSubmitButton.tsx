import { Button, CircularProgress } from '@mui/material';
import { busyButtonProps } from '../../../utils/formA11y';

interface InviteSubmitButtonProps {
  submitting: boolean;
  disabled: boolean;
}

export function InviteSubmitButton({
  submitting,
  disabled,
}: InviteSubmitButtonProps): React.JSX.Element {
  return (
    <Button
      type="submit"
      variant="contained"
      color="success"
      disabled={disabled}
      {...busyButtonProps(submitting)}
      startIcon={
        submitting ? <CircularProgress size={16} sx={{ color: 'rgba(255,255,255,0.7)' }} /> : null
      }
    >
      {submitting ? 'Creating account…' : 'Create account'}
    </Button>
  );
}
