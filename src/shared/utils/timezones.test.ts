import { detectTimezone, listTimezones } from './timezones';

describe('timezones', () => {
  it('detects a valid timezone', () => {
    expect(() => new Intl.DateTimeFormat('en-US', { timeZone: detectTimezone() })).not.toThrow();
  });

  it('falls back to UTC when the browser reports an unknown timezone', () => {
    const spy = vi
      .spyOn(Intl, 'DateTimeFormat')
      .mockImplementation(
        () => ({ resolvedOptions: () => ({ timeZone: 'Mars/Olympus' }) }) as Intl.DateTimeFormat,
      );

    expect(detectTimezone()).toBe('UTC');

    spy.mockRestore();
  });

  it('lists IANA timezones and always includes UTC', () => {
    const timezones = listTimezones();

    expect(timezones).toContain('America/Sao_Paulo');
    expect(timezones).toContain('UTC');
  });

  it('adds UTC when the runtime does not report it', () => {
    const spy = vi.spyOn(Intl, 'supportedValuesOf').mockReturnValue(['Europe/Lisbon']);

    expect(listTimezones()).toEqual(['UTC', 'Europe/Lisbon']);

    spy.mockRestore();
  });
});
