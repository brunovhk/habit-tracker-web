import { CalendarCheck } from 'lucide-react';

export function DashboardPage() {
  return (
    <section aria-labelledby="dashboard-title">
      <h1 id="dashboard-title" className="text-2xl font-semibold tracking-tight">
        Dashboard
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Your daily check-ins, streaks and completion stats will show up here.
      </p>

      <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <CalendarCheck className="size-10 text-slate-400" aria-hidden="true" />
        <h2 className="mt-4 text-base font-medium">Nothing to track yet</h2>
        <p className="mt-1 max-w-sm text-sm text-slate-600">
          This is a placeholder. Goals and check-ins arrive in the next stages.
        </p>
      </div>
    </section>
  );
}
