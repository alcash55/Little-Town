import { CircularProgress, List } from '@mui/material';
import { SideBarGroup } from './SideBarGroup';
import { SideBarLink } from './SideBarLink';
import type { SidebarItem } from './sidebarTypes';

interface SideBarNavProps {
  loading: boolean;
  items: SidebarItem[];
  onNavigate: () => void;
}

export function SideBarNav({ loading, items, onNavigate }: SideBarNavProps): React.JSX.Element {
  if (loading) {
    return <CircularProgress aria-label="Loading navigation" />;
  }

  return (
    <List component="nav" aria-label="Site navigation" disablePadding>
      {items.map((item) =>
        item.children ? (
          <SideBarGroup key={item.href} item={item} onNavigate={onNavigate} />
        ) : (
          <SideBarLink key={item.href} item={item} onNavigate={onNavigate} />
        ),
      )}
    </List>
  );
}
