import type { LucideIcon } from 'lucide-react';

interface StatTileProps {
  label: string;
  value: string;
  /** Context under the value, e.g. "of 3 goals". */
  hint?: string;
  icon: LucideIcon;
}

export function StatTile({ label, value, hint, icon: Icon }: StatTileProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <Icon className="size-4 text-slate-400" aria-hidden="true" />
        {label}
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
