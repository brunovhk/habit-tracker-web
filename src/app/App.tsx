import { useState } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { ErrorBoundary } from '@/shared/components/ErrorBoundary';
import { ErrorFallback } from '@/shared/components/ErrorFallback';
import { Providers } from './providers';
import { routes } from './routes';

export function App() {
  const [router] = useState(() => createBrowserRouter(routes));

  return (
    <ErrorBoundary
      fallback={(reset) => (
        <ErrorFallback
          onRetry={reset}
          className="flex min-h-screen items-center justify-center p-6"
        />
      )}
    >
      <Providers>
        <RouterProvider router={router} />
      </Providers>
    </ErrorBoundary>
  );
}
