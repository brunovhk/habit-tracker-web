import { getDemoAccount, parseEnv } from './env';

describe('parseEnv', () => {
  it('accepts a relative proxy path', () => {
    expect(parseEnv({ VITE_API_BASE_URL: '/api' }).VITE_API_BASE_URL).toBe('/api');
  });

  it('accepts an absolute URL and strips trailing slashes', () => {
    expect(parseEnv({ VITE_API_BASE_URL: 'http://localhost:3000//' }).VITE_API_BASE_URL).toBe(
      'http://localhost:3000',
    );
  });

  it('throws a readable error when the variable is missing', () => {
    expect(() => parseEnv({})).toThrow(/Invalid environment configuration: VITE_API_BASE_URL/);
  });

  it('rejects values that are neither a path nor an absolute URL', () => {
    expect(() => parseEnv({ VITE_API_BASE_URL: 'not a url' })).toThrow(/absolute URL or a path/);
  });

  it('has no demo account unless one is configured', () => {
    expect(getDemoAccount(parseEnv({ VITE_API_BASE_URL: '/api' }))).toBeNull();
    expect(
      getDemoAccount(
        parseEnv({ VITE_API_BASE_URL: '/api', VITE_DEMO_EMAIL: '', VITE_DEMO_PASSWORD: '' }),
      ),
    ).toBeNull();
  });

  it('reads the demo account when both values are set', () => {
    const env = parseEnv({
      VITE_API_BASE_URL: '/api',
      VITE_DEMO_EMAIL: ' demo@example.com ',
      VITE_DEMO_PASSWORD: 'demo-pass-123',
    });

    expect(getDemoAccount(env)).toEqual({ email: 'demo@example.com', password: 'demo-pass-123' });
  });

  it('rejects a demo account with only one of the two values', () => {
    expect(() =>
      parseEnv({ VITE_API_BASE_URL: '/api', VITE_DEMO_EMAIL: 'demo@example.com' }),
    ).toThrow(/both VITE_DEMO_EMAIL and VITE_DEMO_PASSWORD/);
  });
});
