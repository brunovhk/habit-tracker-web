import { goalFormSchema, goalListSchema, goalSchema } from './goal.schemas';

const apiGoal = {
  id: 'g1',
  title: 'Read',
  description: null,
  timezone: null,
  isArchived: false,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
};

describe('goalSchema', () => {
  it('parses a goal and a list of goals from the API', () => {
    expect(goalSchema.parse(apiGoal)).toEqual(apiGoal);
    expect(goalListSchema.parse([apiGoal, { ...apiGoal, id: 'g2', timezone: 'UTC' }])).toHaveLength(
      2,
    );
  });

  it('rejects a response that does not match the contract', () => {
    expect(goalSchema.safeParse({ ...apiGoal, isArchived: 'no' }).success).toBe(false);
    expect(goalListSchema.safeParse([{ id: 'g1' }]).success).toBe(false);
  });
});

describe('goalFormSchema', () => {
  const valid = { title: 'Read', description: '', timezone: '' };

  it('accepts a title alone and trims the text fields', () => {
    const result = goalFormSchema.safeParse({ ...valid, title: '  Read  ', description: ' x ' });

    expect(result.data).toMatchObject({ title: 'Read', description: 'x' });
  });

  it.each([
    [{ title: '   ' }, 'Enter a title'],
    [{ title: 'x'.repeat(121) }, 'Use at most 120 characters'],
    [{ description: 'x'.repeat(1001) }, 'Use at most 1000 characters'],
    [{ timezone: 'Mars/Olympus' }, 'Choose a valid timezone'],
  ])('rejects %j', (override, message) => {
    const result = goalFormSchema.safeParse({ ...valid, ...override });

    expect(result.error?.issues[0]?.message).toBe(message);
  });

  it('accepts a valid IANA timezone and an empty one', () => {
    expect(goalFormSchema.safeParse({ ...valid, timezone: 'Europe/Lisbon' }).success).toBe(true);
    expect(goalFormSchema.safeParse(valid).success).toBe(true);
  });
});
