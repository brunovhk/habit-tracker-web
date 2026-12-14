import { useLocation, useNavigate, useRouteError } from 'react-router-dom';
import { ErrorFallback } from './ErrorFallback';

/**
 * `errorElement` for the app routes: React Router renders it in place of the failed page,
 * inside the layout that has the navigation, so the shell survives.
 */
export function RouteError() {
  const error = useRouteError();
  const navigate = useNavigate();
  const location = useLocation();

  if (import.meta.env.DEV) {
    console.error('Route error', error);
  }

  return (
    <ErrorFallback
      onRetry={() => {
        // Navigating to the same URL clears the route error and renders the page again.
        void navigate(location, { replace: true });
      }}
    />
  );
}
