import { getRedirectPath } from './redirect';

describe('getRedirectPath', () => {
  it('returns the page the visitor came from', () => {
    expect(getRedirectPath({ from: { pathname: '/goals/42' } })).toBe('/goals/42');
  });

  it.each([
    ['no state', null],
    ['a state without "from"', { other: true }],
    ['a "from" without a pathname', { from: {} }],
    ['an absolute URL', { from: { pathname: 'https://evil.example.com' } }],
    ['a protocol-relative URL', { from: { pathname: '//evil.example.com' } }],
    ['a non-string pathname', { from: { pathname: 42 } }],
  ])('falls back to the dashboard for %s', (_label, state) => {
    expect(getRedirectPath(state)).toBe('/');
  });
});
