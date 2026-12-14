import { Target } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import { OfflineBanner } from '@/shared/components/OfflineBanner';

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="absolute inset-x-0 top-0">
        <OfflineBanner />
      </div>
      <div className="mb-6 flex items-center gap-2 text-xl font-semibold text-slate-900">
        <Target className="size-7 text-indigo-600" aria-hidden="true" />
        Habit Tracker
      </div>
      <main className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <Outlet />
      </main>
    </div>
  );
}
