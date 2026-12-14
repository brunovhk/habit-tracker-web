import { Navigate, type RouteObject } from 'react-router-dom';
import { GuestRoute } from '@/features/auth/components/GuestRoute';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { GoalDetailPage } from '@/features/goals/pages/GoalDetailPage';
import { GoalsPage } from '@/features/goals/pages/GoalsPage';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { AppShell } from '@/layouts/AppShell';
import { AuthLayout } from '@/layouts/AuthLayout';
import { RouteError } from '@/shared/components/RouteError';

export const routes: RouteObject[] = [
  {
    // Last resort: a crash in the shell, a guard or a layout lands here instead of a blank page.
    errorElement: <RouteError />,
    children: [
      {
        element: <GuestRoute />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              { path: '/login', element: <LoginPage /> },
              { path: '/register', element: <RegisterPage /> },
            ],
          },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: '/',
            element: <AppShell />,
            children: [
              {
                // A crash in one page replaces only the page: the navigation stays usable.
                errorElement: <RouteError />,
                children: [
                  { index: true, element: <DashboardPage /> },
                  { path: 'goals', element: <GoalsPage /> },
                  { path: 'goals/:goalId', element: <GoalDetailPage /> },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
];
