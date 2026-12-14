import { useLocation, useNavigate, useRouteError } from 'react-router-dom';
import { isChunkLoadError } from '@/shared/utils/chunk-error';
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

  if (isChunkLoadError(error)) {
    // A lazy page failed to download (usually a new version was deployed). The failure is cached
    // by React.lazy, so the only way out is a fresh page load.
    return (
      <ErrorFallback
        description="A new version of the app may be available. Reload the page to continue."
        retryLabel="Reload page"
        onRetry={() => {
          window.location.reload();
        }}
      />
    );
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
