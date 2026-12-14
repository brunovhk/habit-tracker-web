import { greeting, todayMessage } from './greeting';

describe('greeting', () => {
  it.each([
    [0, 'Good morning'],
    [11, 'Good morning'],
    [12, 'Good afternoon'],
    [17, 'Good afternoon'],
    [18, 'Good evening'],
    [23, 'Good evening'],
  ])('says the right thing at %i:00', (hour, expected) => {
    expect(greeting(new Date(2026, 11, 14, hour))).toBe(expected);
  });
});

describe('todayMessage', () => {
  it('counts what is left when nothing is done yet', () => {
    expect(todayMessage(0, 3)).toBe('3 goals to check in today.');
    expect(todayMessage(0, 1)).toBe('1 goal to check in today.');
  });

  it('counts progress without ever shaming a day off', () => {
    expect(todayMessage(1, 3)).toBe('1 done, 2 to go.');
  });

  it('celebrates when everything is checked in', () => {
    expect(todayMessage(3, 3)).toBe('Every goal is checked in. Nice work.');
  });
});
