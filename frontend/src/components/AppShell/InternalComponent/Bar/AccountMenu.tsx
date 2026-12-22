import { useState } from 'react';
import { IconButton, Menu, MenuItem, Typography } from '@mui/material';
import Logout from '@mui/icons-material/Logout';
import { darkTheme } from '../../../../layout/Theme';
import type { User } from '../../../LoginModal/useLoginModal';
import { UserAvatar } from './UserAvatar';

interface AccountMenuProps {
  user: User;
  onLogout: () => void;
}

export function AccountMenu({ user, onLogout }: AccountMenuProps): React.JSX.Element {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    onLogout();
    handleMenuClose();
  };

  return (
    <>
      <IconButton
        size="large"
        aria-label="User menu"
        onClick={(event) => setAnchorEl(event.currentTarget)}
        sx={{ p: 0.5, '&:hover': { bgcolor: 'action.hover' } }}
      >
        <UserAvatar user={user} />
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        slotProps={{
          paper: {
            sx: {
              bgcolor: darkTheme.palette.secondary.main,
              border: `1px solid ${darkTheme.palette.divider}`,
              color: 'text.primary',
            },
          },
        }}
      >
        <MenuItem onClick={handleMenuClose}>
          <Typography variant="body2">Role: {user.role}</Typography>
        </MenuItem>
        <MenuItem onClick={handleLogout}>
          <Logout sx={{ mr: 1 }} />
          Logout
        </MenuItem>
      </Menu>
    </>
  );
}
