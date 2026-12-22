import { Box, Button, CircularProgress } from '@mui/material';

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
        disabled={isSubmitting}
        startIcon={
          isSubmitting ? (
            <CircularProgress size={16} sx={{ color: 'rgba(255,255,255,0.7)' }} />
          ) : null
        }
        sx={{
          bgcolor: (theme) => theme.palette.primary.main,
          color: 'white',
          minWidth: 90,
          '&:hover': { bgcolor: '#2e2e2e' },
        }}
      >
        {isSubmitting ? 'Logging in…' : 'Login'}
      </Button>
    </Box>
  );
}
