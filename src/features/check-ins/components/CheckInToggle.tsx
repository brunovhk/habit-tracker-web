import { Check, Undo2 } from 'lucide-react';
import { Button } from '@/shared/components/Button';
import { useCheckIn, useUndoCheckIn } from '../hooks/useCheckInMutations';
import { useCheckIns } from '../hooks/useCheckIns';

interface CheckInToggleProps {
  goalId: string;
  /** Today in the goal's timezone, `YYYY-MM-DD`. */
  day: string;
  /** The month `day` belongs to, `YYYY-MM`. */
  month: string;
  disabled?: boolean;
}

/** Checks in for today, or undoes today's check-in, with an optimistic update. */
export function CheckInToggle({ goalId, day, month, disabled = false }: CheckInToggleProps) {
  const checkIns = useCheckIns(goalId, month);
  const checkIn = useCheckIn(goalId, month);
  const undo = useUndoCheckIn(goalId, month);
  const checkedToday = checkIns.data?.some((entry) => entry.date === day) ?? false;
  const busy = checkIn.isPending || undo.isPending;

  if (checkedToday) {
    return (
      <Button
        variant="ghost"
        disabled={disabled || busy}
        onClick={() => {
          undo.mutate({ day });
        }}
        aria-label="Undo today's check-in"
        className="text-emerald-700"
      >
        <Check className="size-4" aria-hidden="true" />
        Checked in
        <Undo2 className="size-4 text-slate-400" aria-hidden="true" />
      </Button>
    );
  }

  return (
    <Button
      disabled={disabled || busy || checkIns.isPending}
      onClick={() => {
        checkIn.mutate({ day });
      }}
    >
      <Check className="size-4" aria-hidden="true" />
      Check in today
    </Button>
  );
}
