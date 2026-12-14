import { checkedByDay, trackGoal } from '@/features/check-ins/utils/tracking';
import { makeCheckIn, makeGoal } from '@/test/api';
import {
  activityByDay,
  bestWeekday,
  goalRates,
  monthRates,
  periodDays,
  summarizeActivity,
  weekdayRates,
} from './insights';

// Monday the 14th, noon in UTC.
const NOW = new Date('2026-12-14T12:00:00Z');
const read = trackGoal(
  makeGoal({ id: 'g1', title: 'Read', createdAt: '2026-12-07T12:00:00.000Z' }),
  'UTC',
  [],
  NOW,
);
const run = trackGoal(
  makeGoal({ id: 'g2', title: 'Run', createdAt: '2026-12-10T12:00:00.000Z' }),
  'UTC',
  [],
  NOW,
);

function checkedOf(entries: [string, string][]) {
  return checkedByDay(
    new Map([
      [
        'g1',
        entries
          .filter(([id]) => id === 'g1')
          .map(([, date]) => makeCheckIn({ goalId: 'g1', date })),
      ],
      [
        'g2',
        entries
          .filter(([id]) => id === 'g2')
          .map(([, date]) => makeCheckIn({ goalId: 'g2', date })),
      ],
    ]),
  );
}

describe('periodDays', () => {
  it('runs from the first day of the first month to today', () => {
    const days = periodDays(['2026-11', '2026-12'], '2026-12-14');

    expect(days[0]).toBe('2026-11-01');
    expect(days.at(-1)).toBe('2026-12-14');
    expect(days).toHaveLength(30 + 14);
  });
});

describe('activityByDay', () => {
  const checked = checkedOf([
    ['g1', '2026-12-08'],
    ['g2', '2026-12-10'],
    ['g1', '2026-12-10'],
    ['g1', '2026-12-14'],
  ]);
  const activity = activityByDay([read, run], checked, periodDays(['2026-12'], '2026-12-14'));

  it('counts the goals that existed and the ones checked in', () => {
    expect(activity.get('2026-12-05')).toEqual({ done: 0, total: 0 });
    expect(activity.get('2026-12-08')).toEqual({ done: 1, total: 1 });
    expect(activity.get('2026-12-09')).toEqual({ done: 0, total: 1 });
    expect(activity.get('2026-12-10')).toEqual({ done: 2, total: 2 });
  });

  it('leaves a goal out of today until it is checked in', () => {
    // Read is checked in today; Run is still open and does not count as missed.
    expect(activity.get('2026-12-14')).toEqual({ done: 1, total: 1 });
  });
});

describe('summarizeActivity', () => {
  it('counts check-ins, active days, tracked days and perfect days', () => {
    const activity = new Map([
      ['2026-12-01', { done: 0, total: 0 }],
      ['2026-12-02', { done: 0, total: 2 }],
      ['2026-12-03', { done: 1, total: 2 }],
      ['2026-12-04', { done: 2, total: 2 }],
    ]);

    expect(summarizeActivity(activity)).toEqual({
      checkIns: 3,
      activeDays: 2,
      trackedDays: 3,
      perfectDays: 1,
    });
  });
});

describe('weekdayRates and bestWeekday', () => {
  // 2026-12-07 is a Monday, 2026-12-08 a Tuesday.
  const activity = new Map([
    ['2026-12-07', { done: 1, total: 2 }],
    ['2026-12-14', { done: 2, total: 2 }],
    ['2026-12-08', { done: 0, total: 2 }],
  ]);
  const rates = weekdayRates(activity);

  it('shares the goal-days done by weekday, Sunday first', () => {
    expect(rates.map((item) => item.weekday)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(rates[1]).toMatchObject({ done: 3, possible: 4, rate: 75 });
    expect(rates[2]).toMatchObject({ done: 0, possible: 2, rate: 0 });
    expect(rates[0]).toMatchObject({ possible: 0, rate: 0 });
  });

  it('picks the best weekday and ignores weekdays that never counted', () => {
    expect(bestWeekday(rates)?.weekday).toBe(1);
    expect(bestWeekday(weekdayRates(new Map()))).toBeNull();
  });

  it('keeps the earliest weekday on a tie', () => {
    const tie = weekdayRates(
      new Map([
        ['2026-12-07', { done: 1, total: 1 }],
        ['2026-12-08', { done: 1, total: 1 }],
      ]),
    );

    expect(bestWeekday(tie)?.weekday).toBe(1);
  });
});

describe('monthRates', () => {
  it('shares the goal-days done in each month', () => {
    const activity = new Map([
      ['2026-11-30', { done: 1, total: 2 }],
      ['2026-12-01', { done: 3, total: 3 }],
      ['2026-12-02', { done: 0, total: 3 }],
    ]);

    expect(monthRates(activity, ['2026-11', '2026-12', '2027-01'])).toEqual([
      { month: '2026-11', done: 1, possible: 2, rate: 50 },
      { month: '2026-12', done: 3, possible: 6, rate: 50 },
      { month: '2027-01', done: 0, possible: 0, rate: 0 },
    ]);
  });
});

describe('goalRates', () => {
  it('shares the days of each goal that were checked in, from when it started', () => {
    const checked = checkedOf([
      ['g1', '2026-12-08'],
      ['g1', '2026-12-09'],
      ['g2', '2026-12-10'],
    ]);

    const rates = goalRates([read, run], checked, periodDays(['2026-12'], '2026-12-14'));

    // Read: Dec 7 to 13 are 7 days (the open 14th is left out), 2 of them checked in.
    expect(rates[0]).toEqual({ id: 'g1', title: 'Read', done: 2, possible: 7, rate: 28.6 });
    // Run: Dec 10 to 13 are 4 days, 1 checked in.
    expect(rates[1]).toEqual({ id: 'g2', title: 'Run', done: 1, possible: 4, rate: 25 });
  });

  it('leaves out a goal that has no day in the period', () => {
    expect(goalRates([read], new Map(), ['2026-11-01'])).toEqual([]);
  });
});
