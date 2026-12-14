import { Check, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/components/Button';
import { cn } from '@/shared/utils/cn';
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
  // The check mark only pops for a check-in made here, not for one that was already there.
  const [justChecked, setJustChecked] = useState(false);

  if (checkedToday) {
    return (
      <Button
        variant="ghost"
        disabled={disabled || busy}
        onClick={() => {
          setJustChecked(false);
          undo.mutate({ day });
        }}
        aria-label="Undo today's check-in"
        className="bg-emerald-50 text-emerald-800 hover:bg-emerald-100 hover:text-emerald-900"
      >
        <Check
          className={cn('size-4', justChecked && 'check-pop')}
          strokeWidth={3}
          aria-hidden="true"
        />
        Checked in
        <Undo2 className="size-4 text-emerald-700/60" aria-hidden="true" />
      </Button>
    );
  }

  return (
    <Button
      disabled={disabled || busy || checkIns.isPending}
      onClick={() => {
        setJustChecked(true);
        checkIn.mutate({ day });
      }}
    >
      <Check className="size-4" strokeWidth={3} aria-hidden="true" />
      Check in today
    </Button>
  );
}
