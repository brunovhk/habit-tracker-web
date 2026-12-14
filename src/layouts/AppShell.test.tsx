import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { API_URL, emptyStats, makeGoal, signedInHandlers, testUser } from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

beforeEach(() => {
  server.use(
    ...signedInHandlers(),
    http.get(`${API_URL}/goals`, () => HttpResponse.json([])),
  );
});

async function openDrawer() {
  const user = userEvent.setup();
  renderApp();
  const toggle = await screen.findByRole('button', { name: 'Open menu' });
  await user.click(toggle);
  return { user, toggle, drawer: await screen.findByRole('dialog', { name: 'Navigation' }) };
}

describe('mobile navigation drawer', () => {
  it('is closed until the menu button is pressed', async () => {
    renderApp();

    const toggle = await screen.findByRole('button', { name: 'Open menu' });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-haspopup', 'dialog');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens as a labelled dialog with the links and the signed-in user', async () => {
    const { toggle, drawer } = await openDrawer();

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(
      within(drawer).getByRole('navigation', { name: 'Mobile navigation' }),
    ).toBeInTheDocument();
    expect(within(drawer).getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/');
    expect(within(drawer).getByRole('link', { name: 'Goals' })).toHaveAttribute('href', '/goals');
    expect(within(drawer).getByText('Jane')).toBeInTheDocument();
    expect(within(drawer).getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });

  it('closes with its close button', async () => {
    const { user, toggle, drawer } = await openDrawer();

    await user.click(within(drawer).getByRole('button', { name: 'Close menu' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when the backdrop is clicked, but not when the content is', async () => {
    const { drawer } = await openDrawer();

    fireEvent.click(within(drawer).getByRole('navigation', { name: 'Mobile navigation' }));
    expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeInTheDocument();

    fireEvent.click(drawer);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('reports a native close (Escape) back to the shell', async () => {
    const { toggle, drawer } = await openDrawer();

    fireEvent(drawer, new Event('close'));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes after following a link', async () => {
    const { user, drawer } = await openDrawer();

    await user.click(within(drawer).getByRole('link', { name: 'Goals' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Goals' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes by itself when the window grows to desktop width', async () => {
    let listener: ((event: MediaQueryListEvent) => void) | undefined;
    const matchMedia = vi.fn(() => ({
      matches: false,
      addEventListener: (_type: string, handler: (event: MediaQueryListEvent) => void) => {
        listener = handler;
      },
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', matchMedia);
    await openDrawer();

    act(() => {
      listener?.({ matches: true } as MediaQueryListEvent);
    });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it('keeps the drawer open when the window changes but stays narrow', async () => {
    let listener: ((event: MediaQueryListEvent) => void) | undefined;
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        addEventListener: (_type: string, handler: (event: MediaQueryListEvent) => void) => {
          listener = handler;
        },
        removeEventListener: vi.fn(),
      })),
    );
    await openDrawer();

    act(() => {
      listener?.({ matches: false } as MediaQueryListEvent);
    });

    expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});

describe('signed-in user panel', () => {
  it('falls back to the email, and its initial, when the account has no name', async () => {
    server.use(...signedInHandlers({ ...testUser, name: null }));
    renderApp();

    expect((await screen.findAllByText('jane@example.com')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('J').length).toBeGreaterThan(0);
  });
});

describe('keyboard and screen reader support', () => {
  it('offers a skip link before the navigation', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' });

    await user.tab();

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('does not steal focus on the first load', async () => {
    renderApp();
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' });

    expect(screen.getByRole('main')).not.toHaveFocus();
  });

  it('moves focus to the page and updates the title after navigating', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' });
    expect(document.title).toBe('Dashboard · Habit Tracker');

    await user.click(
      within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('link', {
        name: 'Goals',
      }),
    );

    expect(await screen.findByRole('heading', { level: 1, name: 'Goals' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
    expect(document.title).toBe('Goals · Habit Tracker');
  });

  it('keeps one h1 per page and nests the goal titles under it', async () => {
    server.use(
      http.get(`${API_URL}/goals`, () => HttpResponse.json([makeGoal({ title: 'Read' })])),
      http.get(`${API_URL}/goals/:id/check-ins`, () => HttpResponse.json([])),
      http.get(`${API_URL}/goals/:id/stats`, () => HttpResponse.json(emptyStats)),
    );
    renderApp('/goals');

    expect(await screen.findAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(await screen.findByRole('heading', { level: 2, name: 'Read' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
  });
});
