import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { FullScreenSpinner } from '@/shared/components/FullScreenSpinner';
import { useAuth } from '../hooks/useAuth';
import { SessionUnavailable } from './SessionUnavailable';

export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <FullScreenSpinner label="Restoring your session" />;
  }
  if (status === 'unavailable') {
    return <SessionUnavailable />;
  }
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}
