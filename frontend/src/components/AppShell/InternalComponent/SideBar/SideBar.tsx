import { Box, Drawer } from '@mui/material';
import { useOnboarding } from '../../../Onboarding';
import { SideBarIntroButton } from './SideBarIntroButton';
import { SideBarMobileHeader } from './SideBarMobileHeader';
import { SideBarNav } from './SideBarNav';
import type { SidebarItem } from './sidebarTypes';

interface Props {
  loading: boolean;
  openSidebar: boolean;
  setOpenSidebar: (value: boolean) => void;
  sidebarItems: SidebarItem[];
  width: string | number;
  desktop: boolean;
}

export default function SideBar({
  loading,
  openSidebar,
  setOpenSidebar,
  sidebarItems,
  width,
  desktop,
}: Props): React.JSX.Element {
  const { showIntro, canShowIntro } = useOnboarding();
  const close = () => setOpenSidebar(false);

  return (
    <Drawer
      id="sidebar"
      anchor="left"
      variant={desktop ? 'permanent' : 'temporary'}
      sx={desktop ? { width, flexShrink: 0, height: '100%' } : undefined}
      open={openSidebar}
      onClose={close}
      slotProps={{
        paper: {
          // Only the temporary drawer is a modal dialog, and a dialog needs a name.
          'aria-label': desktop ? undefined : 'Site menu',
          sx: {
            width,
            height: desktop ? '100%' : '100dvh',
            position: desktop ? 'relative' : undefined,
            bgcolor: 'background.paper',
            borderRight: 1,
            borderColor: 'divider',
          },
        },
      }}
    >
      {!desktop && <SideBarMobileHeader onClose={close} />}
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: 2 }}>
        <SideBarNav loading={loading} items={sidebarItems} onNavigate={close} />
      </Box>
      {canShowIntro && (
        <SideBarIntroButton
          onClick={() => {
            close();
            showIntro();
          }}
        />
      )}
    </Drawer>
  );
}
