import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { act } from 'react';
import { emitSessionExpired, getAccessToken } from '@/core/auth/token-store';
import { API_URL, apiError, signedInHandlers, signedOutHandlers, testUser } from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

describe('session restore and route guards', () => {
  it('shows a loading state, then the dashboard when the refresh cookie is valid', async () => {
    server.use(...signedInHandlers());
    renderApp('/');

    expect(screen.getByRole('status')).toHaveTextContent('Restoring your session');
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(getAccessToken()).toBe('token-1');
  });

  it('redirects a visitor without a session from a protected page to the login', async () => {
    server.use(...signedOutHandlers());
    renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
  });

  it('keeps a signed-in user away from the login and register pages', async () => {
    server.use(...signedInHandlers());
    renderApp('/login');

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('treats an unreachable API during restore as signed out', async () => {
    server.use(http.post(`${API_URL}/auth/refresh`, () => HttpResponse.error()));
    renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('keeps the session recoverable when the refresh is rate limited (429)', async () => {
    let calls = 0;
    // The first matching handler wins, so the counting refresh handler goes first.
    server.use(
      http.post(`${API_URL}/auth/refresh`, () => {
        calls += 1;
        return calls === 1
          ? apiError(429, 'Too many requests')
          : HttpResponse.json({ accessToken: 'token-1' });
      }),
      ...signedInHandlers(),
    );
    const user = userEvent.setup();
    renderApp('/');

    // Not the sign-in page: the cookie may still be valid.
    expect(await screen.findByRole('alert')).toHaveTextContent('We could not restore your session');
    expect(screen.queryByRole('heading', { name: 'Sign in' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('also offers a retry when loading the profile is rate limited', async () => {
    server.use(
      http.post(`${API_URL}/auth/refresh`, () => HttpResponse.json({ accessToken: 'token-1' })),
      http.get(`${API_URL}/auth/me`, () => apiError(429, 'Too many requests')),
    );
    renderApp('/');

    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
  });

  it('does not show the sign-in form to a rate limited visitor either', async () => {
    server.use(http.post(`${API_URL}/auth/refresh`, () => apiError(429, 'Too many requests')));
    renderApp('/login');

    expect(await screen.findByRole('alert')).toHaveTextContent('We could not restore your session');
  });

  it('treats a malformed profile as signed out and drops the token', async () => {
    server.use(
      http.post(`${API_URL}/auth/refresh`, () => HttpResponse.json({ accessToken: 'token-1' })),
      http.get(`${API_URL}/auth/me`, () => HttpResponse.json({ unexpected: true })),
    );
    renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(getAccessToken()).toBeNull();
  });

  it('sends the user to the login when the session expires while using the app', async () => {
    server.use(...signedInHandlers());
    renderApp('/');
    await screen.findByRole('heading', { name: 'Dashboard' });

    act(() => {
      emitSessionExpired();
    });

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('sends unknown paths to the dashboard', async () => {
    server.use(...signedInHandlers());
    renderApp('/nowhere');

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('refreshes once even when the session is restored twice at the same time', async () => {
    let refreshes = 0;
    server.use(
      http.post(`${API_URL}/auth/refresh`, async () => {
        refreshes += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return HttpResponse.json({ accessToken: 'token-1' });
      }),
      http.get(`${API_URL}/auth/me`, () => HttpResponse.json(testUser)),
    );

    renderApp('/');
    renderApp('/');

    await waitFor(() => {
      expect(screen.getAllByRole('heading', { name: 'Dashboard' }).length).toBeGreaterThan(0);
    });
    expect(refreshes).toBe(1);
  });
});

describe('sign out', () => {
  it('revokes the session and returns to the login page', async () => {
    const user = userEvent.setup();
    let loggedOut = false;
    server.use(
      ...signedInHandlers(),
      http.post(`${API_URL}/auth/logout`, () => {
        loggedOut = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(loggedOut).toBe(true);
    expect(getAccessToken()).toBeNull();
  });

  it('signs out locally even when the API call fails', async () => {
    const user = userEvent.setup();
    server.use(
      ...signedInHandlers(),
      http.post(`${API_URL}/auth/logout`, () => apiError(500, 'Boom')),
    );
    renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });
});
