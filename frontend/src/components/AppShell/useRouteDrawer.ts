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

/**
 * Sidebar drawer state that closes, scrolls the content to the top and moves
 * focus into it on every route change. Without the focus move, the link that
 * was clicked is gone and keyboard and screen reader users restart from the top
 * of the document (WCAG 2.4.3).
 */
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
  // Compared by value, not a first-run flag, so StrictMode's dev-only effect replay does not count as a navigation.
  const focusedPath = useRef(pathname);
  useEffect(() => {
    const main = content.current;
    main?.scrollTo({ top: 0 });
    // A page load keeps the browser's own starting focus.
    if (focusedPath.current === pathname) return;
    focusedPath.current = pathname;
    // A page that already placed focus itself (an autofocused field) keeps it.
    const active = document.activeElement;
    if (main && !(active && active !== main && main.contains(active))) {
      main.focus({ preventScroll: true });
    }
  }, [pathname]);
  return { openSidebar, setOpenSidebar, content };
}
