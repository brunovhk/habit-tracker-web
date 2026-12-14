import { render, screen } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import userEvent from '@testing-library/user-event';
import { signedOutHandlers } from '@/test/api';
import { server } from '@/test/server';
import { App } from './App';

let crash = true;

vi.mock('./providers', async (importOriginal) => {
  const actual = await importOriginal<{ Providers: ComponentType<{ children: ReactNode }> }>();
  return {
    Providers: ({ children }: { children: ReactNode }) => {
      if (crash) {
        throw new Error('providers failed');
      }
      return <actual.Providers>{children}</actual.Providers>;
    },
  };
});

describe('App root error boundary', () => {
  it('shows a recoverable fallback instead of a blank page when the providers crash', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    server.use(...signedOutHandlers());
    const user = userEvent.setup();
    crash = true;
    render(<App />);

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');

    crash = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
  });
});
