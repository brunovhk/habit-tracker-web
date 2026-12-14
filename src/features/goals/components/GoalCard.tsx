import { Link } from 'react-router-dom';
import { Archive, ArchiveRestore, Flame, Globe, Pencil, Trash2 } from 'lucide-react';
import { CheckInToggle } from '@/features/check-ins/components/CheckInToggle';
import { useGoalStats } from '@/features/stats/hooks/useGoalStats';
import { cn } from '@/shared/utils/cn';
import { effectiveTimezone, monthOf, todayIn } from '@/shared/utils/dates';
import type { Goal } from '../schemas/goal.schemas';

interface GoalCardProps {
  goal: Goal;
  userTimezone: string;
  onEdit: (goal: Goal) => void;
  onToggleArchive: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
}

function IconAction({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600"
    >
      {children}
    </button>
  );
}

export function GoalCard({ goal, userTimezone, onEdit, onToggleArchive, onDelete }: GoalCardProps) {
  const timezone = effectiveTimezone(goal.timezone, userTimezone);
  const today = todayIn(timezone);
  const stats = useGoalStats(goal.id);

  return (
    <li
      className={cn(
        'min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm',
        goal.isArchived && 'opacity-75',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-base font-semibold break-words">
            <Link to={`/goals/${goal.id}`} className="hover:underline">
              {goal.title}
            </Link>
          </h3>
          {goal.description && <p className="mt-1 text-sm text-slate-600">{goal.description}</p>}
        </div>
        <div className="flex shrink-0">
          <IconAction
            label={`Edit ${goal.title}`}
            onClick={() => {
              onEdit(goal);
            }}
          >
            <Pencil className="size-4" aria-hidden="true" />
          </IconAction>
          <IconAction
            label={`${goal.isArchived ? 'Unarchive' : 'Archive'} ${goal.title}`}
            onClick={() => {
              onToggleArchive(goal);
            }}
          >
            {goal.isArchived ? (
              <ArchiveRestore className="size-4" aria-hidden="true" />
            ) : (
              <Archive className="size-4" aria-hidden="true" />
            )}
          </IconAction>
          <IconAction
            label={`Delete ${goal.title}`}
            onClick={() => {
              onDelete(goal);
            }}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </IconAction>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Flame className="size-4 text-orange-500" aria-hidden="true" />
            {stats.data ? `${String(stats.data.currentStreak)}-day streak` : 'Streak loading'}
          </span>
          <span className="inline-flex items-center gap-1">
            <Globe className="size-4" aria-hidden="true" />
            {timezone}
          </span>
          {goal.isArchived && <span className="font-medium text-slate-600">Archived</span>}
        </div>
        <CheckInToggle
          goalId={goal.id}
          day={today}
          month={monthOf(today)}
          disabled={goal.isArchived}
        />
      </div>
    </li>
  );
}
