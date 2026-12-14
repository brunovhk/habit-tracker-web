import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { Providers } from '@/app/providers';
import { signedInHandlers } from '@/test/api';
import { server } from '@/test/server';
import { routes } from './routes';

let crash = true;
let crashWith: Error = new Error('boom');

vi.mock('@/features/goals/pages/GoalsPage', () => ({
  GoalsPage: () => {
    if (crash) {
      throw crashWith;
    }
    return <h1>Goals</h1>;
  },
}));

beforeEach(() => {
  crash = true;
  crashWith = new Error('boom');
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('route error handling', () => {
  it('replaces only the crashed page: the navigation keeps working', async () => {
    const user = userEvent.setup();
    server.use(...signedInHandlers());
    render(
      <Providers>
        <RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/goals'] })} />
      </Providers>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Dashboard' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('renders the page again on "Try again" once the cause is gone', async () => {
    const user = userEvent.setup();
    server.use(...signedInHandlers());
    render(
      <Providers>
        <RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/goals'] })} />
      </Providers>,
    );
    await screen.findByRole('alert');

    crash = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Goals' })).toBeInTheDocument();
  });

  it('asks for a page reload when a lazy chunk could not be downloaded', async () => {
    const user = userEvent.setup();
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });
    crashWith = new Error('Failed to fetch dynamically imported module: /assets/GoalsPage.js');
    server.use(...signedInHandlers());
    render(
      <Providers>
        <RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/goals'] })} />
      </Providers>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('A new version of the app');
    await user.click(screen.getByRole('button', { name: 'Reload page' }));

    expect(reload).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});
