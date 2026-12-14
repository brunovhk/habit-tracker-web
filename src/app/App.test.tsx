import { onlineManager } from '@tanstack/react-query';
import { act, screen } from '@testing-library/react';
import { signedInHandlers, signedOutHandlers } from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

describe('App shell and dashboard', () => {
  beforeEach(() => {
    server.use(...signedInHandlers());
  });

  it('renders the placeholder dashboard inside the shell', async () => {
    renderApp();

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/');
  });

  it('shows the signed-in user in the shell', async () => {
    renderApp();

    // The shell renders the user in the sidebar and in the (collapsed) mobile menu.
    expect((await screen.findAllByText('Jane')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('jane@example.com').length).toBeGreaterThan(0);
  });

  it('warns inside the shell when the connection drops', async () => {
    renderApp();
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' });

    act(() => {
      onlineManager.setOnline(false);
    });

    expect(screen.getByText(/You are offline/)).toBeInTheDocument();
  });

  it('warns on the sign-in page too', async () => {
    server.use(...signedOutHandlers());
    renderApp('/login');
    await screen.findByRole('heading', { name: 'Sign in' });

    act(() => {
      onlineManager.setOnline(false);
    });

    expect(screen.getByText(/You are offline/)).toBeInTheDocument();
  });
});
