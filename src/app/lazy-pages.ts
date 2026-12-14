import { lazy } from 'react';

// Each page is its own chunk, so the first visit only downloads what it shows.
export const DashboardPage = lazy(() =>
  import('@/features/dashboard/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
export const GoalsPage = lazy(() =>
  import('@/features/goals/pages/GoalsPage').then((m) => ({ default: m.GoalsPage })),
);
export const GoalDetailPage = lazy(() =>
  import('@/features/goals/pages/GoalDetailPage').then((m) => ({ default: m.GoalDetailPage })),
);
export const LoginPage = lazy(() =>
  import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
export const RegisterPage = lazy(() =>
  import('@/features/auth/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
export const CalendarPage = lazy(() =>
  import('@/features/calendar/pages/CalendarPage').then((m) => ({ default: m.CalendarPage })),
);
export const HistoryPage = lazy(() =>
  import('@/features/history/pages/HistoryPage').then((m) => ({ default: m.HistoryPage })),
);
export const AchievementsPage = lazy(() =>
  import('@/features/achievements/pages/AchievementsPage').then((m) => ({
    default: m.AchievementsPage,
  })),
);
export const InsightsPage = lazy(() =>
  import('@/features/insights/pages/InsightsPage').then((m) => ({ default: m.InsightsPage })),
);
