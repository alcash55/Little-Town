import { ListItemButton, ListItemIcon, ListItemText } from '@mui/material';
import { NavLink } from 'react-router-dom';
import { sidebarItemSx } from './sidebarItemSx';
import type { SidebarItem } from './sidebarTypes';

interface SideBarLinkProps {
  item: SidebarItem;
  onNavigate: () => void;
}

export function SideBarLink({ item, onNavigate }: SideBarLinkProps): React.JSX.Element {
  const content = (
    <>
      <ListItemIcon>{item.icon}</ListItemIcon>
      <ListItemText primary={item.title} />
    </>
  );

  if (item.href.startsWith('http')) {
    return (
      <ListItemButton
        component="a"
        href={item.href}
        target="_blank"
        rel="noreferrer"
        onClick={onNavigate}
        sx={sidebarItemSx}
      >
        {content}
      </ListItemButton>
    );
  }

  return (
    <ListItemButton
      component={NavLink}
      to={item.href}
      end={item.href === '/'}
      onClick={onNavigate}
      sx={sidebarItemSx}
    >
      {content}
    </ListItemButton>
  );
}
