import { chartHeight, formatDays, formatGoalTick, formatPercent, truncate } from './chart-theme';

describe('chart helpers', () => {
  it('truncates long goal names with an ellipsis and leaves short ones alone', () => {
    expect(truncate('Read')).toBe('Read');
    expect(truncate('x'.repeat(22))).toBe('x'.repeat(22));
    expect(truncate('x'.repeat(30))).toBe(`${'x'.repeat(21)}…`);
    expect(truncate('abcdef', 4)).toBe('abc…');
  });

  it('formats axis ticks without mistaking the tick index for a length', () => {
    expect(formatGoalTick('Read for 20 minutes every single day')).toBe('Read for 20 minutes e…');
    expect(['Run'].map((value) => formatGoalTick(value))).toEqual(['Run']);
    // Narrow screens leave less room for the name.
    expect(formatGoalTick('Read for 20 minutes every day', true)).toBe('Read for 20 …');
  });

  it('formats tooltip values', () => {
    expect(formatDays(7)).toBe('7 days');
    expect(formatPercent(62.5)).toBe('62.5%');
  });

  it('grows the chart with the number of goals and bars', () => {
    expect(chartHeight(3, 2)).toBeGreaterThan(chartHeight(3, 1));
    expect(chartHeight(4, 1)).toBeGreaterThan(chartHeight(2, 1));
  });
});
