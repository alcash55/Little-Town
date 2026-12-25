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

// MUI menus and popovers carry no dialog role, so they are matched by class.
// Autocomplete's listbox lives in a Popper, but focus stays in its input inside
// whatever overlay hosts it.
const OVERLAY_SELECTOR = [
  '[role="dialog"]',
  '[role="alertdialog"]',
  'dialog[open]',
  '.MuiModal-root',
  '.MuiPopover-root',
  '.MuiMenu-root',
  '.MuiPopper-root',
].join(', ');

/**
 * Focus belongs to the new page only when nothing else claimed it. The element
 * that held focus when navigation started counts as unclaimed even if it is
 * still in the DOM (a page that stays mounted across the change), while an
 * element the new page focused itself, or one inside an open dialog, menu or
 * popover, is kept. A route change can land while one of those is open, for
 * example when a lazy page finishes loading or the user goes Back, and moving
 * focus then discards what they were typing.
 */
function focusIsUnclaimed(active: Element | null, departed: Element | null): boolean {
  if (!active || active === document.body) return true;
  if (active.closest(OVERLAY_SELECTOR)) return false;
  return active === departed;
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
  // The same pass reads what held focus before the new page commits.
  const [sidebarPath, setSidebarPath] = useState(pathname);
  const [departed, setDeparted] = useState<Element | null>(null);
  if (sidebarPath !== pathname) {
    setSidebarPath(pathname);
    setOpenSidebar(false);
    setDeparted(document.activeElement);
  }
  // Compared by value, not a first-run flag, so StrictMode's dev-only effect replay does not count as a navigation.
  const focusedPath = useRef(pathname);
  useEffect(() => {
    const main = content.current;
    main?.scrollTo({ top: 0 });
    // A page load keeps the browser's own starting focus.
    if (focusedPath.current === pathname) return;
    focusedPath.current = pathname;
    if (main && focusIsUnclaimed(document.activeElement, departed)) {
      main.focus({ preventScroll: true });
    }
  }, [pathname, departed]);
  return { openSidebar, setOpenSidebar, content };
}
