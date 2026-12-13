import { parseEnv } from './env';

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
});
