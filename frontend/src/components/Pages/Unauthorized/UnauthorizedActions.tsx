import { Button, Stack } from '@mui/material';

interface UnauthorizedActionsProps {
  showLogin: boolean;
  onLogin: () => void;
  onHome: () => void;
}

export function UnauthorizedActions({
  showLogin,
  onLogin,
  onHome,
}: UnauthorizedActionsProps): React.JSX.Element {
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
      }}
    >
      {showLogin ? (
        <Button variant="outlined" color="success" onClick={onLogin}>
          Log In
        </Button>
      ) : null}
      <Button variant="outlined" color="success" onClick={onHome}>
        Go Home
      </Button>
    </Stack>
  );
}
