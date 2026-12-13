import { isValidTimezone, loginSchema, registerSchema } from './auth.schemas';

const validRegistration = {
  name: 'Jane',
  email: 'jane@example.com',
  password: 'a-long-passphrase',
  confirmPassword: 'a-long-passphrase',
  timezone: 'America/Sao_Paulo',
};

function firstMessage(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.error?.issues[0]?.message;
}

describe('loginSchema', () => {
  it('accepts valid credentials and trims the email', () => {
    const result = loginSchema.safeParse({ email: '  jane@example.com ', password: 'x' });

    expect(result.success).toBe(true);
    expect(result.data?.email).toBe('jane@example.com');
  });

  it.each([
    [{ email: '', password: 'x' }, 'Enter your email'],
    [{ email: 'not-an-email', password: 'x' }, 'Enter a valid email address'],
    [{ email: 'jane@example.com', password: '' }, 'Enter your password'],
  ])('rejects %j', (values, message) => {
    expect(firstMessage(loginSchema.safeParse(values))).toBe(message);
  });
});

describe('registerSchema', () => {
  it('accepts a complete registration, with or without a name', () => {
    expect(registerSchema.safeParse(validRegistration).success).toBe(true);
    expect(registerSchema.safeParse({ ...validRegistration, name: '' }).success).toBe(true);
  });

  it('requires a password of 8 to 128 characters', () => {
    const short = registerSchema.safeParse({
      ...validRegistration,
      password: 'short',
      confirmPassword: 'short',
    });
    const long = 'x'.repeat(129);
    const tooLong = registerSchema.safeParse({
      ...validRegistration,
      password: long,
      confirmPassword: long,
    });

    expect(firstMessage(short)).toBe('Use at least 8 characters');
    expect(firstMessage(tooLong)).toBe('Use at most 128 characters');
  });

  it('flags a mismatching confirmation on the confirmPassword field', () => {
    const result = registerSchema.safeParse({ ...validRegistration, confirmPassword: 'other' });

    expect(result.error?.issues[0]?.path).toEqual(['confirmPassword']);
    expect(firstMessage(result)).toBe('Passwords do not match');
  });

  it('rejects an unknown timezone and an overly long name', () => {
    expect(
      firstMessage(registerSchema.safeParse({ ...validRegistration, timezone: 'Mars/Olympus' })),
    ).toBe('Choose a valid timezone');
    expect(
      firstMessage(registerSchema.safeParse({ ...validRegistration, name: 'x'.repeat(101) })),
    ).toBe('Use at most 100 characters');
  });
});

describe('isValidTimezone', () => {
  it('accepts IANA names and rejects anything else', () => {
    expect(isValidTimezone('UTC')).toBe(true);
    expect(isValidTimezone('Europe/Lisbon')).toBe(true);
    expect(isValidTimezone('Mars/Olympus')).toBe(false);
  });
});
