import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { API_URL, apiError, signedOutHandlers, testUser } from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

async function openLogin() {
  server.use(...signedOutHandlers());
  const user = userEvent.setup();
  renderApp('/login');
  await screen.findByRole('heading', { name: 'Sign in' });
  return user;
}

describe('LoginPage', () => {
  it('titles the tab for the page', async () => {
    await openLogin();

    expect(document.title).toBe('Sign in · Habit Tracker');
  });

  it('offers no demo account when none is configured', async () => {
    await openLogin();

    expect(screen.queryByRole('heading', { name: 'Try the demo' })).not.toBeInTheDocument();
  });

  it('shows inline validation without calling the API', async () => {
    const user = await openLogin();
    let called = false;
    server.use(
      http.post(`${API_URL}/auth/login`, () => {
        called = true;
        return HttpResponse.json({ accessToken: 'x' });
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your email')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(called).toBe(false);
  });

  it('signs in and lands on the dashboard', async () => {
    const user = await openLogin();
    let body: unknown;
    server.use(
      http.post(`${API_URL}/auth/login`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ accessToken: 'token-2' });
      }),
      http.get(`${API_URL}/auth/me`, () => HttpResponse.json(testUser)),
    );

    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'a-long-passphrase');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(body).toEqual({ email: 'jane@example.com', password: 'a-long-passphrase' });
  });

  it('shows a clear message for wrong credentials', async () => {
    const user = await openLogin();
    server.use(
      http.post(`${API_URL}/auth/login`, () => apiError(401, 'Invalid email or password')),
    );

    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('reports an unreachable server', async () => {
    const user = await openLogin();
    server.use(http.post(`${API_URL}/auth/login`, () => HttpResponse.error()));

    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'a-long-passphrase');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText(/Cannot reach the server/)).toBeInTheDocument();
  });

  it('leaves the rate-limit message to the toast', async () => {
    const user = await openLogin();
    server.use(http.post(`${API_URL}/auth/login`, () => apiError(429, 'Too many requests')));

    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'a-long-passphrase');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeEnabled();
    expect(screen.queryByText('Invalid email or password.')).not.toBeInTheDocument();
  });

  it('links to the register page', async () => {
    const user = await openLogin();

    await user.click(screen.getByRole('link', { name: 'Create an account' }));

    expect(await screen.findByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
  });
});
