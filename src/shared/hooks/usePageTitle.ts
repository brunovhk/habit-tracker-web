import { useEffect } from 'react';

const APP_NAME = 'Habit Tracker';

/**
 * Sets the browser tab title for the current page. Screen readers announce it on navigation,
 * and it tells tabs apart in the history.
 */
export function usePageTitle(title: string | undefined): void {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
    return () => {
      document.title = APP_NAME;
    };
  }, [title]);
}
