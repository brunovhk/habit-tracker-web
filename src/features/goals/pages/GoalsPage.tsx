import { Plus, Target } from 'lucide-react';
import { useState } from 'react';
import { normalizeError } from '@/core/http/api-error';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { Button } from '@/shared/components/Button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog';
import { Dialog } from '@/shared/components/Dialog';
import { EmptyState } from '@/shared/components/EmptyState';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { cn } from '@/shared/utils/cn';
import { GoalCard } from '../components/GoalCard';
import { GoalForm } from '../components/GoalForm';
import { GoalsListSkeleton } from '../components/GoalsListSkeleton';
import { useDeleteGoal, useUpdateGoal } from '../hooks/useGoalMutations';
import { useGoals } from '../hooks/useGoals';
import { GOAL_FILTERS, type Goal, type GoalFilter } from '../schemas/goal.schemas';

const FILTER_LABELS: Record<GoalFilter, string> = {
  active: 'Active',
  archived: 'Archived',
  all: 'All',
};

const EMPTY_COPY: Record<GoalFilter, { title: string; description: string }> = {
  active: {
    title: 'No active goals yet',
    description: 'Create your first goal and check in every day to build a streak.',
  },
  archived: {
    title: 'No archived goals',
    description: 'Goals you archive show up here and stop accepting check-ins.',
  },
  all: {
    title: 'No goals yet',
    description: 'Create your first goal and check in every day to build a streak.',
  },
};

export function GoalsPage() {
  usePageTitle('Goals');
  const { user } = useAuth();
  const [filter, setFilter] = useState<GoalFilter>('active');
  const [editing, setEditing] = useState<Goal | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Goal | null>(null);
  const goals = useGoals(filter);
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();
  const closeForm = () => {
    setEditing(null);
  };

  const handleToggleArchive = (goal: Goal) => {
    updateGoal.mutate({
      id: goal.id,
      changes: { isArchived: !goal.isArchived },
      successMessage: goal.isArchived ? 'Goal unarchived' : 'Goal archived',
    });
  };

  return (
    <section aria-labelledby="goals-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="goals-title" className="text-2xl font-semibold tracking-tight">
            Goals
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Check in every day to keep your streaks alive.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing('new');
          }}
        >
          <Plus className="size-4" aria-hidden="true" />
          New goal
        </Button>
      </div>

      <div
        className="mt-6 inline-flex gap-1 rounded-lg bg-slate-100 p-1"
        role="group"
        aria-label="Filter goals"
      >
        {GOAL_FILTERS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={filter === option}
            onClick={() => {
              setFilter(option);
            }}
            className={cn(
              'rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600',
              filter === option
                ? 'bg-white text-slate-900 shadow-card'
                : 'text-slate-600 hover:text-slate-900',
            )}
          >
            {FILTER_LABELS[option]}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {goals.isPending && <GoalsListSkeleton />}
        {goals.isError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {normalizeError(goals.error).message}{' '}
            <button
              type="button"
              className="font-medium underline"
              onClick={() => {
                void goals.refetch();
              }}
            >
              Try again
            </button>
          </div>
        )}
        {goals.data?.length === 0 && (
          <EmptyState
            icon={Target}
            {...EMPTY_COPY[filter]}
            action={
              filter !== 'archived' && (
                <Button
                  onClick={() => {
                    setEditing('new');
                  }}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  New goal
                </Button>
              )
            }
          />
        )}
        {goals.data && goals.data.length > 0 && (
          <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {goals.data.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                userTimezone={user?.timezone ?? 'UTC'}
                onEdit={setEditing}
                onToggleArchive={handleToggleArchive}
                onDelete={setDeleting}
              />
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={editing !== null}
        onClose={closeForm}
        title={editing === 'new' ? 'New goal' : 'Edit goal'}
      >
        <GoalForm
          goal={editing === 'new' ? undefined : (editing ?? undefined)}
          onDone={closeForm}
        />
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete goal"
        description={
          <>
            Delete <strong>{deleting?.title}</strong> and all of its check-ins? This cannot be
            undone.
          </>
        }
        confirmLabel="Delete goal"
        loading={deleteGoal.isPending}
        onCancel={() => {
          setDeleting(null);
        }}
        onConfirm={() => {
          if (deleting) {
            deleteGoal.mutate(deleting.id, {
              onSettled: () => {
                setDeleting(null);
              },
            });
          }
        }}
      />
    </section>
  );
}
