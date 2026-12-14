import { formatDayLabel, formatMonthLabel, monthGrid, shiftDay, shiftMonth } from './calendar';

describe('monthGrid', () => {
  it('lists every day and offsets the first day to its weekday', () => {
    // 2026-12-01 is a Tuesday: two blanks after Sunday and Monday.
    const grid = monthGrid('2026-12');

    expect(grid.days).toHaveLength(31);
    expect(grid.days[0]).toBe('2026-12-01');
    expect(grid.days.at(-1)).toBe('2026-12-31');
    expect(grid.leadingBlanks).toBe(2);
  });

  it('handles a month that starts on Sunday and a leap February', () => {
    expect(monthGrid('2026-02').leadingBlanks).toBe(0);
    expect(monthGrid('2028-02').days).toHaveLength(29);
    expect(monthGrid('2026-02').days).toHaveLength(28);
  });
});

describe('shiftMonth', () => {
  it('moves across year boundaries in both directions', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-03', 0)).toBe('2026-03');
  });
});

describe('shiftDay', () => {
  it('moves across month and year boundaries', () => {
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftDay('2026-12-13', 7)).toBe('2026-12-20');
  });
});

describe('labels', () => {
  it('formats a month and a day for people', () => {
    expect(formatMonthLabel('2026-12')).toBe('December 2026');
    expect(formatDayLabel('2026-12-13')).toBe('Sunday, December 13, 2026');
  });
});
