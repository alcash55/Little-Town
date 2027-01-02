import { useState } from 'react';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import {
  Box,
  Collapse,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import { SideBarLink } from './SideBarLink';
import { sidebarItemSx } from './sidebarItemSx';
import type { SidebarItem } from './sidebarTypes';

interface SideBarGroupProps {
  item: SidebarItem;
  onNavigate: () => void;
}

export function SideBarGroup({ item, onNavigate }: SideBarGroupProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(true);

  return (
    <Box>
      <ListItemButton
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        sx={sidebarItemSx}
      >
        <ListItemIcon>{item.icon}</ListItemIcon>
        <ListItemText primary={item.title} />
        {expanded ? <ExpandLess /> : <ExpandMore />}
      </ListItemButton>
      <Collapse in={expanded}>
        {/* The links are not list items, so a div avoids an invalid ul. */}
        <List component="div" disablePadding sx={{ pl: 2 }}>
          {item.children?.map((child) => (
            <SideBarLink key={child.href} item={child} onNavigate={onNavigate} />
          ))}
        </List>
      </Collapse>
      <Divider sx={{ my: 1 }} />
    </Box>
  );
}
