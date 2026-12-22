import { IconButton } from '@mui/material';
import Login from '@mui/icons-material/Login';
import { useLoginModal } from '../../../LoginModal/useLoginModal';

export function LoginButton(): React.JSX.Element {
  const { openLogin, prefetchLoginModal } = useLoginModal();
  return (
    <IconButton
      size="large"
      aria-label="Login"
      onClick={openLogin}
      onMouseEnter={prefetchLoginModal}
      sx={{ color: 'text.primary', '&:hover': { bgcolor: 'action.hover' } }}
    >
      <Login />
    </IconButton>
  );
}
