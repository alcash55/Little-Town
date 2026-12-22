import { lazy, Suspense } from 'react';
import { Box } from '@mui/material';
import { useLoginModal } from '../../../LoginModal/useLoginModal';
import type { User } from '../../../LoginModal/useLoginModal';
import { useImpersonationTarget } from '../Impersonation';
import { AccountMenu } from './AccountMenu';

// Lazy: pulls in @mui/material's Autocomplete, which only ever renders for
// admins (gated below). Splitting it out keeps Autocomplete's weight out of
// the app shell chunk every visitor downloads on first paint.
const ImpersonationControl = lazy(() =>
  import('../Impersonation/ImpersonationControl').then((m) => ({
    default: m.ImpersonationControl,
  })),
);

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
        // fallback={null}: this is a single icon button in a fixed-size
        // toolbar slot, not a page. A skeleton would just be layout
        // noise for the split-second the chunk takes to load.
        <Suspense fallback={null}>
          <ImpersonationControl
            activeTarget={impersonationTarget}
            onActivate={activateImpersonation}
            onClear={clearImpersonation}
          />
        </Suspense>
      )}
      <AccountMenu user={user} onLogout={logout} />
    </Box>
  );
}
