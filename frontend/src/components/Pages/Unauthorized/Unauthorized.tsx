import { Box, Typography } from '@mui/material';
import LockOutlined from '@mui/icons-material/LockOutlined';
import { useNavigate, useLocation } from 'react-router-dom';
import { darkTheme } from '../../../layout/Theme';
import { useLoginModal } from '../../LoginModal/useLoginModal';
import { useEffectiveRole } from '../../../utils/useEffectiveRole';
import PageLayout from '../../../layout/PageLayout/PageLayout';
import { readDeniedReturnPath } from '../../AppShell/InternalComponent/Impersonation/readDeniedReturnPath';
import { UnauthorizedActions } from './UnauthorizedActions';
import { useRecheckOnRoleChange } from './useRecheckOnRoleChange';
import { LoadingContainer } from '../../LoadingContainer/LoadingContainer';

const Unauthorized = (): React.JSX.Element => {
  const navigate = useNavigate();
  const location = useLocation();
  const { openLogin, user, authReady } = useLoginModal();
  const { role: effectiveRole } = useEffectiveRole();
  const returnPath = readDeniedReturnPath(location);
  const isForbidden = Boolean(user);

  useRecheckOnRoleChange({ ready: authReady, returnPath, role: effectiveRole });

  // Clearing impersonation reloads this page. Hide the old denial until
  // /me settles and the route can be checked against the restored role.
  if (!authReady) return <LoadingContainer loading width={250} height={250} />;

  return (
    <PageLayout
      title={isForbidden ? 'Access Denied' : 'Login Required'}
      align="center"
      maxWidth={500}
    >
      <Box sx={{ color: darkTheme.palette.text.secondary, fontSize: 64 }}>
        <LockOutlined fontSize="inherit" />
      </Box>
      <Typography
        variant="body1"
        sx={{ textAlign: 'left', color: darkTheme.palette.text.secondary }}
      >
        {isForbidden
          ? "You don't have permission to view this page."
          : 'You need to log in to access this page.'}
      </Typography>
      <UnauthorizedActions showLogin={!user} onLogin={openLogin} onHome={() => navigate('/')} />
    </PageLayout>
  );
};

export default Unauthorized;
