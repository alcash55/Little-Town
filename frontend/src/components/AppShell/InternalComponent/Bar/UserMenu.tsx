import { Box } from '@mui/material';
import { useLoginModal } from '../../../LoginModal/useLoginModal';
import type { User } from '../../../LoginModal/useLoginModal';
import { useImpersonationTarget } from '../Impersonation';
import { AccountMenu } from './AccountMenu';
import { LazyImpersonationControl } from './LazyImpersonationControl';

interface UserMenuProps {
  user: User;
}

export function UserMenu({ user }: UserMenuProps): React.JSX.Element {
  const { logout } = useLoginModal();
  const {
    target: impersonationTarget,
    activate: activateImpersonation,
    clear: clearImpersonation,
  } = useImpersonationTarget();

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      {user.role === 'admin' && (
        <LazyImpersonationControl
          activeTarget={impersonationTarget}
          onActivate={activateImpersonation}
          onClear={clearImpersonation}
        />
      )}
      <AccountMenu user={user} onLogout={logout} />
    </Box>
  );
}
