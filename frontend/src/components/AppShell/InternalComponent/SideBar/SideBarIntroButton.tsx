import HelpOutline from '@mui/icons-material/HelpOutlineOutlined';
import { Box, ListItemButton, ListItemIcon, ListItemText } from '@mui/material';
import { sidebarItemSx } from './sidebarItemSx';

interface SideBarIntroButtonProps {
  onClick: () => void;
}

export function SideBarIntroButton({ onClick }: SideBarIntroButtonProps): React.JSX.Element {
  return (
    <Box sx={{ borderTop: 1, borderColor: 'divider', p: 2 }}>
      <ListItemButton onClick={onClick} sx={sidebarItemSx}>
        <ListItemIcon>
          <HelpOutline />
        </ListItemIcon>
        <ListItemText primary="Show intro" />
      </ListItemButton>
    </Box>
  );
}
