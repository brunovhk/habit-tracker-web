import { Check, Undo2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useCheckIn, useUndoCheckIn } from '@/features/check-ins/hooks/useCheckInMutations';
import type { CheckIn } from '@/features/check-ins/schemas/check-in.schemas';
import { goalsOnDay, type TrackedGoal } from '@/features/check-ins/utils/tracking';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { formatDayLabel } from '@/shared/utils/calendar';
import { monthOf } from '@/shared/utils/dates';
import { pluralize } from '@/shared/utils/format';

interface GoalDayRowProps {
  item: TrackedGoal;
  day: string;
  checkIn: CheckIn | undefined;
}

function GoalDayRow({ item, day, checkIn }: GoalDayRowProps) {
  const month = monthOf(day);
  const create = useCheckIn(item.goal.id, month);
  const undo = useUndoCheckIn(item.goal.id, month);
  const [note, setNote] = useState('');
  const title = item.goal.title;

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    create.mutate({ day, note: note.trim(), explicitDate: day !== item.today });
    setNote('');
  };

  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 font-medium break-words">{title}</p>
        {checkIn && (
          <Button
            variant="ghost"
            aria-label={`Undo check-in for ${title}`}
            loading={undo.isPending}
            onClick={() => {
              undo.mutate({ day });
            }}
            className="-my-1 shrink-0 px-2 py-1"
          >
            <Undo2 className="size-4" aria-hidden="true" />
            Undo
          </Button>
        )}
      </div>
      {checkIn ? (
        <p className="mt-1 text-sm text-emerald-700">
          <Check className="mr-1 inline size-4 align-text-bottom" aria-hidden="true" />
          Checked in
          {checkIn.note && <span className="text-slate-600"> · {checkIn.note}</span>}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-2 flex gap-2">
          <input
            type="text"
            aria-label={`Note for ${title}`}
            placeholder="Add a note (optional)"
            maxLength={500}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
            }}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-indigo-600"
          />
          <Button type="submit" aria-label={`Check in ${title}`} className="shrink-0 py-1.5">
            <Check className="size-4" aria-hidden="true" />
            Check in
          </Button>
        </form>
      )}
    </li>
  );
}

interface DayPanelProps {
  day: string;
  tracked: readonly TrackedGoal[];
  /** The check-ins of the day by goal id. */
  checkInsByGoal: ReadonlyMap<string, CheckIn | undefined>;
}

/** The goals of one day with what was done and what can still be checked in or undone. */
export function DayPanel({ day, tracked, checkInsByGoal }: DayPanelProps) {
  const goals = goalsOnDay(tracked, day);
  const done = goals.filter((item) => checkInsByGoal.get(item.goal.id)).length;

  return (
    <Card className="p-4 sm:p-6" aria-labelledby="day-panel-title">
      <h2 id="day-panel-title" className="text-base font-semibold">
        {formatDayLabel(day)}
      </h2>
      {goals.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">
          No goal counted on this day: it is either before your goals were created or still ahead.
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-slate-600" role="status">
            {done} of {pluralize(goals.length, 'goal')} checked in
          </p>
          <ul className="mt-4 divide-y divide-slate-200/80">
            {goals.map((item) => (
              <GoalDayRow
                key={item.goal.id}
                item={item}
                day={day}
                checkIn={checkInsByGoal.get(item.goal.id)}
              />
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
