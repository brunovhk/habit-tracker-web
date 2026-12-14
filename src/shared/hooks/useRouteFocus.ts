import { useEffect, useRef, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * After a client-side navigation, moves focus to the page so keyboard and screen reader users
 * land at the top of the new content instead of staying on the link they pressed. The first
 * render is skipped: on a fresh page load the browser already starts at the top.
 */
export function useRouteFocus(target: RefObject<HTMLElement | null>): void {
  const { pathname } = useLocation();
  const previous = useRef(pathname);

  useEffect(() => {
    if (previous.current !== pathname) {
      previous.current = pathname;
      target.current?.focus({ preventScroll: true });
    }
  }, [pathname, target]);
}
