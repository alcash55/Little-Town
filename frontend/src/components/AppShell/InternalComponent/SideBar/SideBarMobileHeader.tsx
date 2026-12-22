import Close from '@mui/icons-material/Close';
import { Divider, IconButton, Toolbar, Typography } from '@mui/material';
import { clan } from '../../../../config/clan';

interface SideBarMobileHeaderProps {
  onClose: () => void;
}

export function SideBarMobileHeader({ onClose }: SideBarMobileHeaderProps): React.JSX.Element {
  return (
    <>
      <Toolbar sx={{ gap: 2, justifyContent: 'space-between' }}>
        <Typography variant="h6" sx={{ overflowWrap: 'anywhere' }}>
          {clan.name}
        </Typography>
        <IconButton aria-label="Close menu" onClick={onClose}>
          <Close />
        </IconButton>
      </Toolbar>
      <Divider />
    </>
  );
}
