import type { CheckIn } from '@/features/check-ins/schemas/check-in.schemas';
import type { Goal } from '@/features/goals/schemas/goal.schemas';

export interface TimelineEntry {
  id: string;
  goalId: string;
  title: string;
  isArchived: boolean;
  note: string | null;
}

export interface TimelineDay {
  /** `YYYY-MM-DD`. */
  day: string;
  entries: TimelineEntry[];
}

interface TimelineOptions {
  /** Keep only the check-ins of this goal. */
  goalId?: string;
  /** Keep only the check-ins that have a note. */
  onlyNotes?: boolean;
}

/** Check-ins grouped by day, the latest day first and the goals of a day in alphabetical order. */
export function buildTimeline(
  goals: readonly Goal[],
  byGoal: ReadonlyMap<string, readonly CheckIn[]>,
  { goalId, onlyNotes = false }: TimelineOptions = {},
): TimelineDay[] {
  const days = new Map<string, TimelineEntry[]>();
  goals.forEach((goal) => {
    if (goalId !== undefined && goal.id !== goalId) {
      return;
    }
    (byGoal.get(goal.id) ?? []).forEach((checkIn) => {
      if (onlyNotes && !checkIn.note) {
        return;
      }
      const entries = days.get(checkIn.date) ?? [];
      entries.push({
        id: checkIn.id,
        goalId: goal.id,
        title: goal.title,
        isArchived: goal.isArchived,
        note: checkIn.note,
      });
      days.set(checkIn.date, entries);
    });
  });
  return [...days]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([day, entries]) => ({
      day,
      entries: entries.sort((a, b) => a.title.localeCompare(b.title)),
    }));
}
