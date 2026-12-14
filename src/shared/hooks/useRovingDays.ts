import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { shiftDay } from '@/shared/utils/calendar';

/**
 * Keyboard support for a month grid: one day is in the tab order, the arrow keys move by a day
 * or a week, and Home and End jump to the first and last day of the month.
 */
export function useRovingDays(days: readonly string[], preferred: string) {
  const [focusedDay, setFocusedDay] = useState<string | null>(null);
  const elements = useRef(new Map<string, HTMLElement>());
  const pendingFocus = useRef<string | null>(null);
  const tabStop =
    focusedDay && days.includes(focusedDay)
      ? focusedDay
      : days.includes(preferred)
        ? preferred
        : (days[0] ?? null);

  useEffect(() => {
    if (pendingFocus.current) {
      elements.current.get(pendingFocus.current)?.focus();
      pendingFocus.current = null;
    }
  });

  const onKeyDown = (event: KeyboardEvent<HTMLElement>, day: string) => {
    const moves: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const delta = moves[event.key];
    let target: string | undefined;
    if (delta !== undefined) {
      target = shiftDay(day, delta);
    } else if (event.key === 'Home') {
      target = days[0];
    } else if (event.key === 'End') {
      target = days.at(-1);
    }
    if (target === undefined || !days.includes(target)) {
      return;
    }
    event.preventDefault();
    pendingFocus.current = target;
    setFocusedDay(target);
  };

  return {
    tabStop,
    /** Props for the element of one day. */
    dayProps: (day: string) => ({
      tabIndex: day === tabStop ? 0 : -1,
      ref: (element: HTMLElement | null) => {
        if (element) {
          elements.current.set(day, element);
        } else {
          elements.current.delete(day);
        }
      },
      onFocus: () => {
        setFocusedDay(day);
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        onKeyDown(event, day);
      },
    }),
    /** Forget the focused day, e.g. after changing month. */
    reset: () => {
      setFocusedDay(null);
    },
  };
}
