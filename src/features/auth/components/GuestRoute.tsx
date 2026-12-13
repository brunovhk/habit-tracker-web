import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { FullScreenSpinner } from '@/shared/components/FullScreenSpinner';
import { useAuth } from '../hooks/useAuth';
import { getRedirectPath } from '../utils/redirect';

export function GuestRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <FullScreenSpinner label="Restoring your session" />;
  }
  if (status === 'authenticated') {
    return <Navigate to={getRedirectPath(location.state)} replace />;
  }
  return <Outlet />;
}
