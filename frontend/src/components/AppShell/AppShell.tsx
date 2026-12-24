import { Box, useMediaQuery, useTheme } from '@mui/material';
import { useMatch, Outlet } from 'react-router-dom';
import { useLoginModal } from '../LoginModal/useLoginModal';
import { useSidebar } from './InternalComponent/SideBar/useSidebar';
import { Bar, SideBar } from './InternalComponent';
import { ImpersonationBannerHost } from './InternalComponent/Impersonation';
import { SkipToContentLink } from './SkipToContentLink';
import { useRouteDrawer } from './useRouteDrawer';

export function AppShell(): React.JSX.Element {
  const { loading, sidebar } = useSidebar();
  const { user } = useLoginModal();
  const recoveryPage = useMatch('/recover') !== null;
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('md'));
  const { openSidebar, setOpenSidebar, content } = useRouteDrawer();
  return (
    <Box sx={{ height: '100dvh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <SkipToContentLink />
      <Bar openSidebar={openSidebar} setOpenSidebar={setOpenSidebar} mobile={mobile} />
      <ImpersonationBannerHost />
      <Box sx={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <SideBar
          loading={loading}
          openSidebar={openSidebar}
          setOpenSidebar={setOpenSidebar}
          sidebarItems={sidebar}
          desktop={!mobile}
          width={mobile ? 'min(90%, 360px)' : 248}
        />
        <Box
          component="main"
          id="main-content"
          ref={content}
          tabIndex={-1}
          sx={{
            flex: 1,
            minWidth: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            bgcolor: 'background.default',
            // Focus lands here after navigation but the region is not a control.
            '&:focus-visible': { outline: 'none' },
          }}
        >
          {/* Recovery removes the link token from the URL and keeps it in memory.
              Preserve it through session restoration and the reset's sign-out. */}
          <Outlet key={recoveryPage ? 'recovery' : user?.id ?? 'guest'} />
        </Box>
      </Box>
    </Box>
  );
}
