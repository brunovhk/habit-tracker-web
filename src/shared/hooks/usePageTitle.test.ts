import { renderHook } from '@testing-library/react';
import { usePageTitle } from './usePageTitle';

describe('usePageTitle', () => {
  it('sets the tab title and restores the app name on unmount', () => {
    const { unmount } = renderHook(() => {
      usePageTitle('Goals');
    });
    expect(document.title).toBe('Goals · Habit Tracker');

    unmount();

    expect(document.title).toBe('Habit Tracker');
  });

  it('follows the title as it changes and falls back to the app name', () => {
    const initialProps: { title?: string } = { title: 'Run' };
    const { rerender } = renderHook(
      ({ title }: { title?: string }) => {
        usePageTitle(title);
      },
      { initialProps },
    );
    expect(document.title).toBe('Run · Habit Tracker');

    rerender({});

    expect(document.title).toBe('Habit Tracker');
  });
});
