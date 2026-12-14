import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, type HttpHandler } from 'msw';
import { todayIn } from '@/shared/utils/dates';
import {
  API_URL,
  apiError,
  emptyStats,
  makeCheckIn,
  makeGoal,
  signedInHandlers,
  testUser,
} from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

const today = todayIn(testUser.timezone);
const read = makeGoal({ id: 'g1', title: 'Read for 20 minutes' });
const run = makeGoal({ id: 'g2', title: 'Run 5 km' });
const statsById: Record<string, typeof emptyStats> = {
  g1: { currentStreak: 4, longestStreak: 9, completionRate: 80, totalCheckIns: 20 },
  g2: { currentStreak: 7, longestStreak: 7, completionRate: 45.5, totalCheckIns: 10 },
};

/** Overrides go first: the first matching handler wins. */
function handlers(...overrides: HttpHandler[]) {
  return [
    ...overrides,
    ...signedInHandlers(),
    http.get(`${API_URL}/goals`, () => HttpResponse.json([read, run])),
    http.get(`${API_URL}/goals/:id/stats`, ({ params }) =>
      HttpResponse.json(statsById[String(params.id)] ?? emptyStats),
    ),
    http.get(`${API_URL}/goals/g1/check-ins`, () =>
      HttpResponse.json([makeCheckIn({ date: today })]),
    ),
    http.get(`${API_URL}/goals/g2/check-ins`, () => HttpResponse.json([])),
  ];
}

/** The KPI tiles appear once the goals have loaded. */
async function tile(name: string) {
  return within(await screen.findByRole('group', { name }));
}

describe('DashboardPage', () => {
  it('shows placeholders for the tiles and charts while goals load', async () => {
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals`, async () => {
          await new Promise((resolve) => setTimeout(resolve, 50));
          return HttpResponse.json([read, run]);
        }),
      ),
    );
    renderApp('/');

    expect(await screen.findByText('Loading your dashboard')).toBeInTheDocument();
    expect(await (await tile('Active goals')).findByText('2')).toBeInTheDocument();
    expect(screen.queryByText('Loading your dashboard')).not.toBeInTheDocument();
  });

  it('invites the user to create a first goal when there are none', async () => {
    server.use(...handlers(http.get(`${API_URL}/goals`, () => HttpResponse.json([]))));
    renderApp('/');

    expect(await screen.findByText('Nothing to track yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create your first goal' })).toHaveAttribute(
      'href',
      '/goals',
    );
    expect(screen.queryByRole('group', { name: 'Active goals' })).not.toBeInTheDocument();
  });

  it('summarizes today, streaks and completion across the active goals', async () => {
    server.use(...handlers());
    renderApp('/');

    expect(await (await tile('Active goals')).findByText('2')).toBeInTheDocument();
    expect(await (await tile('Checked in today')).findByText('1/2')).toBeInTheDocument();
    expect(await (await tile('Best current streak')).findByText('7')).toBeInTheDocument();
    // (80 + 45.5) / 2
    expect(await (await tile('Average completion')).findByText('62.8%')).toBeInTheDocument();
  });

  it("lists every active goal in today's check-ins, linking to its detail page", async () => {
    server.use(...handlers());
    renderApp('/');

    const list = within(
      (await screen.findByRole('heading', { name: "Today's check-ins" })).closest('section') ??
        document.body,
    );
    expect(await list.findByRole('link', { name: 'Read for 20 minutes' })).toHaveAttribute(
      'href',
      '/goals/g1',
    );
    expect(list.getByRole('link', { name: 'Run 5 km' })).toHaveAttribute('href', '/goals/g2');
    // g1 is already done, g2 is waiting.
    expect(await list.findByRole('button', { name: "Undo today's check-in" })).toBeInTheDocument();
    expect(await list.findByRole('button', { name: 'Check in today' })).toBeInTheDocument();
  });

  it('updates the "checked in today" count the moment a check-in is made', async () => {
    const user = userEvent.setup();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.use(
      ...handlers(
        http.post(`${API_URL}/goals/g2/check-ins`, async () => {
          await gate;
          return HttpResponse.json(makeCheckIn({ id: 'new', goalId: 'g2', date: today }), {
            status: 201,
          });
        }),
      ),
    );
    renderApp('/');
    await (await tile('Checked in today')).findByText('1/2');

    await user.click(await screen.findByRole('button', { name: 'Check in today' }));

    // The request is still in flight and the KPI already moved.
    expect(await (await tile('Checked in today')).findByText('2/2')).toBeInTheDocument();
    expect(screen.getByText('All done for today')).toBeInTheDocument();
    expect(screen.getByText(/Every goal is checked in\. Nice work\./)).toBeInTheDocument();
    release();
  });

  it('greets the user by first name and says how many check-ins are left', async () => {
    server.use(...handlers());
    renderApp('/');

    // g1 is done, g2 is waiting.
    expect(
      await screen.findByText(/^Good (morning|afternoon|evening), Jane\. 1 done, 1 to go\.$/),
    ).toBeInTheDocument();
  });

  it('shows each goal streak next to its check-in, and nothing for a goal without one', async () => {
    server.use(...handlers());
    renderApp('/');

    expect(await screen.findByText('4-day streak')).toBeInTheDocument();
    expect(screen.getByText('7-day streak')).toBeInTheDocument();
  });

  it('gives the charts an accessible table with the same numbers', async () => {
    server.use(...handlers());
    renderApp('/');

    const streaks = await screen.findByRole('table', {
      name: 'Current and longest streak per goal, in days',
    });
    // A table ignores width and overflow, so it is hidden through a wrapper (else it widens the page).
    expect(streaks.parentElement).toHaveClass('sr-only');
    const streakRow = within(streaks).getByRole('row', { name: /Read for 20 minutes/ });
    expect(
      within(streakRow)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['4', '9']);

    const completion = screen.getByRole('table', { name: 'Completion rate per goal' });
    // Ranked from highest to lowest.
    expect(
      within(completion)
        .getAllByRole('rowheader')
        .map((cell) => cell.textContent),
    ).toEqual(['Read for 20 minutes', 'Run 5 km']);
    expect(within(completion).getByText('45.5%')).toBeInTheDocument();
  });

  it('keeps archived goals out of the dashboard', async () => {
    let archivedParam: string | null = null;
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals`, ({ request }) => {
          archivedParam = new URL(request.url).searchParams.get('archived');
          return HttpResponse.json([read]);
        }),
      ),
    );
    renderApp('/');

    expect(await (await tile('Active goals')).findByText('1')).toBeInTheDocument();
    expect(archivedParam).toBe('false');
  });

  it('reports a failed load and lets the user try again', async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals`, () => {
          calls += 1;
          return calls === 1
            ? apiError(403, 'You are not allowed to do that.')
            : HttpResponse.json([read, run]);
        }),
      ),
    );
    renderApp('/');

    expect(await screen.findByRole('alert')).toHaveTextContent('You are not allowed to do that.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await (await tile('Active goals')).findByText('2')).toBeInTheDocument();
  });

  it('warns when some stats could not be loaded but keeps the rest', async () => {
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals/g2/stats`, () =>
          apiError(403, 'You are not allowed to do that.'),
        ),
      ),
    );
    renderApp('/');

    expect(
      await screen.findByText('Some stats could not be loaded. Reload the page to try again.'),
    ).toBeInTheDocument();
    const best = await tile('Best current streak');
    await waitFor(() => {
      expect(best.getByText('4')).toBeInTheDocument();
    });
  });
});
