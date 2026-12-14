import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { API_URL, apiError, signedOutHandlers, testUser } from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

async function openRegister() {
  server.use(...signedOutHandlers());
  const user = userEvent.setup();
  renderApp('/register');
  await screen.findByRole('heading', { name: 'Create your account' });
  return user;
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Name (optional)'), 'Jane');
  await user.type(screen.getByLabelText('Email'), 'jane@example.com');
  await user.type(screen.getByLabelText('Password'), 'a-long-passphrase');
  await user.type(screen.getByLabelText('Confirm password'), 'a-long-passphrase');
}

describe('RegisterPage', () => {
  it('titles the tab for the page', async () => {
    await openRegister();

    expect(document.title).toBe('Create account · Habit Tracker');
  });

  it('validates the form before calling the API', async () => {
    const user = await openRegister();

    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'short');
    await user.type(screen.getByLabelText('Confirm password'), 'different');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Use at least 8 characters')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
  });

  it('defaults the timezone to a valid one', async () => {
    await openRegister();

    const timezone = screen.getByLabelText('Timezone');

    expect(timezone).toHaveValue(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });

  it('creates the account, signs in and lands on the dashboard', async () => {
    const user = await openRegister();
    let registered: unknown;
    server.use(
      http.post(`${API_URL}/auth/register`, async ({ request }) => {
        registered = await request.json();
        return HttpResponse.json(testUser, { status: 201 });
      }),
      http.post(`${API_URL}/auth/login`, () => HttpResponse.json({ accessToken: 'token-3' })),
      http.get(`${API_URL}/auth/me`, () => HttpResponse.json(testUser)),
    );

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(registered).toMatchObject({
      email: 'jane@example.com',
      password: 'a-long-passphrase',
      name: 'Jane',
    });
    expect(registered).not.toHaveProperty('confirmPassword');
  });

  it('omits the name when it is left empty', async () => {
    const user = await openRegister();
    let registered: unknown;
    server.use(
      http.post(`${API_URL}/auth/register`, async ({ request }) => {
        registered = await request.json();
        return HttpResponse.json(testUser, { status: 201 });
      }),
      http.post(`${API_URL}/auth/login`, () => HttpResponse.json({ accessToken: 'token-3' })),
      http.get(`${API_URL}/auth/me`, () => HttpResponse.json(testUser)),
    );

    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'a-long-passphrase');
    await user.type(screen.getByLabelText('Confirm password'), 'a-long-passphrase');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await screen.findByRole('heading', { name: 'Dashboard' });
    expect(registered).not.toHaveProperty('name');
  });

  it('maps a 409 onto the email field', async () => {
    const user = await openRegister();
    server.use(
      http.post(`${API_URL}/auth/register`, () => apiError(409, 'Email is already registered')),
    );

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('This email is already registered.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
  });

  it('leaves the rate-limit message to the toast and shows no form error', async () => {
    const user = await openRegister();
    server.use(http.post(`${API_URL}/auth/register`, () => apiError(429, 'Too many requests')));

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('button', { name: 'Create account' })).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('maps server validation messages onto their fields', async () => {
    const user = await openRegister();
    server.use(
      http.post(`${API_URL}/auth/register`, () =>
        apiError(400, ['timezone must be a valid IANA time zone']),
      ),
    );

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('timezone must be a valid IANA time zone')).toBeInTheDocument();
  });

  it('shows other failures as a form-level alert', async () => {
    const user = await openRegister();
    server.use(http.post(`${API_URL}/auth/register`, () => apiError(500, 'Database is down')));

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Database is down');
  });
});
