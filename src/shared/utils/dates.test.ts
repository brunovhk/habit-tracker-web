import { effectiveTimezone, monthOf, todayIn } from './dates';

describe('todayIn', () => {
  // 2026-12-13 23:30 UTC
  const instant = Date.UTC(2026, 11, 13, 23, 30);

  it.each([
    ['UTC', '2026-12-13'],
    ['America/Sao_Paulo', '2026-12-13'],
    ['Pacific/Pago_Pago', '2026-12-13'],
    ['Pacific/Kiritimati', '2026-12-14'],
  ])('resolves the local day in %s', (timezone, expected) => {
    expect(todayIn(timezone, instant)).toBe(expected);
  });

  it('accepts a Date and crosses a month boundary', () => {
    expect(todayIn('Asia/Tokyo', new Date(Date.UTC(2026, 11, 31, 16, 0)))).toBe('2027-01-01');
    expect(todayIn('America/Los_Angeles', new Date(Date.UTC(2027, 0, 1, 3, 0)))).toBe('2026-12-31');
  });

  it('uses the current time by default', () => {
    expect(todayIn('UTC')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('monthOf', () => {
  it('keeps the year and month of a calendar day', () => {
    expect(monthOf('2026-12-13')).toBe('2026-12');
  });
});

describe('effectiveTimezone', () => {
  it('prefers the goal timezone and falls back to the owner', () => {
    expect(effectiveTimezone('Europe/Lisbon', 'America/Sao_Paulo')).toBe('Europe/Lisbon');
    expect(effectiveTimezone(null, 'America/Sao_Paulo')).toBe('America/Sao_Paulo');
  });
});
