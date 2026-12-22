import { Box, Button, IconButton } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { Link } from 'react-router-dom';
import { clan } from '../../../../config/clan';
import { ClanIdentity } from '../../../ClanIdentity/ClanIdentity';

interface BarBrandProps {
  openSidebar: boolean;
  mobile: boolean;
  onToggleSidebar: () => void;
}

export function BarBrand({
  openSidebar,
  mobile,
  onToggleSidebar,
}: BarBrandProps): React.JSX.Element {
  return (
    <Box sx={{ display: 'flex', gap: 2 }}>
      {mobile && (
        <IconButton
          aria-label="Toggle sidebar"
          aria-expanded={openSidebar}
          aria-controls="sidebar"
          size="large"
          onClick={onToggleSidebar}
          sx={{
            display: 'inline-flex',
            color: 'text.primary',
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          <MenuIcon />
        </IconButton>
      )}
      <Button
        component={Link}
        to="/"
        aria-label={`${clan.name} home`}
        sx={{
          color: 'text.primary',
          minWidth: 0,
          p: 0,
          textAlign: 'left',
          '&:hover': { bgcolor: 'transparent' },
        }}
      >
        <ClanIdentity />
      </Button>
    </Box>
  );
}
