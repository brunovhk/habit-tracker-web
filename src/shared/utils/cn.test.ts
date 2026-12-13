import { cn } from './cn';

describe('cn', () => {
  it('joins truthy class names and skips falsy values', () => {
    expect(cn('a', false, undefined, null, 'b', { c: true, d: false })).toBe('a b c');
  });

  it('resolves conflicting Tailwind utilities with the last one winning', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
  });
});
