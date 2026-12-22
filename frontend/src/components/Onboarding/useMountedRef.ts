import { useEffect, useRef, type RefObject } from 'react';

/**
 * True while the component is mounted, for dropping async responses that land
 * after the dialog closed.
 *
 * Re-armed on every effect setup, not just initialized once via useRef.
 * StrictMode's dev-only mount/cleanup/remount cycle runs the cleanup once
 * before the real mount settles, and if the setup body didn't flip the ref
 * back to true, it would stay false and silently discard every response.
 */
export function useMountedRef(): RefObject<boolean> {
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  return mountedRef;
}
