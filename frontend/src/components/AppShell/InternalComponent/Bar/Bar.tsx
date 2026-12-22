import { AppBar, Box, Toolbar } from '@mui/material';
import { useLoginModal } from '../../../LoginModal/useLoginModal';
import { BarBrand } from './BarBrand';
import { LoginButton } from './LoginButton';
import { UserMenu } from './UserMenu';

interface Props {
  openSidebar: boolean;
  mobile: boolean;
  setOpenSidebar: (value: boolean) => void;
}

const Bar = ({ openSidebar, setOpenSidebar, mobile }: Props): React.JSX.Element => {
  const { user } = useLoginModal();

  return (
    <Box sx={{ flexShrink: 0 }}>
      <AppBar
        position="static"
        elevation={0}
        sx={{ bgcolor: 'background.default', borderBottom: 1, borderColor: 'divider' }}
      >
        <Toolbar
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1.5,
            minHeight: { xs: 68, sm: 76 },
            px: { xs: 2, sm: 4 },
          }}
        >
          <BarBrand
            openSidebar={openSidebar}
            mobile={mobile}
            onToggleSidebar={() => setOpenSidebar(!openSidebar)}
          />
          {user ? <UserMenu user={user} /> : <LoginButton />}
        </Toolbar>
      </AppBar>
    </Box>
  );
};

export default Bar;
