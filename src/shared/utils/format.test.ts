import { daysInARow, pluralize } from './format';

describe('pluralize', () => {
  it('uses the singular only for exactly one', () => {
    expect(pluralize(0, 'check-in')).toBe('0 check-ins');
    expect(pluralize(1, 'check-in')).toBe('1 check-in');
    expect(pluralize(2, 'check-in')).toBe('2 check-ins');
    expect(pluralize(3, 'person', 'people')).toBe('3 people');
  });
});

describe('daysInARow', () => {
  it('agrees with the streak length', () => {
    expect(daysInARow(1)).toBe('day in a row');
    expect(daysInARow(0)).toBe('days in a row');
    expect(daysInARow(5)).toBe('days in a row');
    expect(daysInARow(null)).toBe('days in a row');
  });
});
