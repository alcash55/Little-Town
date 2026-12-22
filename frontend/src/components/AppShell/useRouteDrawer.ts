import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from 'react';
import { useLocation } from 'react-router-dom';

interface RouteDrawer {
  openSidebar: boolean;
  setOpenSidebar: Dispatch<SetStateAction<boolean>>;
  content: RefObject<HTMLElement | null>;
}

/** Sidebar drawer state that closes, and scrolls the content to the top, on every route change. */
export function useRouteDrawer(): RouteDrawer {
  const { pathname } = useLocation();
  const [openSidebar, setOpenSidebar] = useState(false);
  const content = useRef<HTMLElement>(null);
  // Adjusting state during render avoids a commit with the drawer still open.
  const [sidebarPath, setSidebarPath] = useState(pathname);
  if (sidebarPath !== pathname) {
    setSidebarPath(pathname);
    setOpenSidebar(false);
  }
  useEffect(() => {
    content.current?.scrollTo({ top: 0 });
  }, [pathname]);
  return { openSidebar, setOpenSidebar, content };
}
