import type { RouteObject } from 'react-router-dom';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { AppShell } from '@/layouts/AppShell';

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [{ index: true, element: <DashboardPage /> }],
  },
];
