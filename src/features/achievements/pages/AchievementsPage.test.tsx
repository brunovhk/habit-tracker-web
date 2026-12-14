import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, type HttpHandler } from 'msw';
import { API_URL, apiError, emptyStats, makeGoal, signedInHandlers } from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

const read = makeGoal({ id: 'g1', title: 'Read' });
const run = makeGoal({ id: 'g2', title: 'Run' });

function handlers(...overrides: HttpHandler[]) {
  return [
    ...overrides,
    ...signedInHandlers(),
    http.get(`${API_URL}/goals`, () => HttpResponse.json([read, run])),
    http.get(`${API_URL}/goals/g1/stats`, () =>
      HttpResponse.json({
        currentStreak: 5,
        longestStreak: 9,
        completionRate: 82.4,
        totalCheckIns: 30,
      }),
    ),
    http.get(`${API_URL}/goals/g2/stats`, () =>
      HttpResponse.json({ ...emptyStats, longestStreak: 3, totalCheckIns: 6, completionRate: 100 }),
    ),
  ];
}

describe('AchievementsPage', () => {
  it('shows what was unlocked and how far the rest is', async () => {
    server.use(...handlers());
    renderApp('/achievements');

    // Streaks 3 and 7, check-ins 1 and 10, consistency 70 and 80, goals 1: seven in all.
    expect(await screen.findByText(/7 of 18 unlocked/)).toBeInTheDocument();
    const streaks = within(screen.getByRole('region', { name: 'Streaks' }));
    expect(
      streaks.getByRole('heading', { name: 'One week strong' }).closest('li'),
    ).toHaveTextContent('Unlocked');
    const twoWeeks = streaks.getByRole('heading', { name: 'Two weeks in' }).closest('li');
    expect(twoWeeks).toHaveTextContent('9 of 14 days');
    expect(
      within(twoWeeks as HTMLElement).getByRole('progressbar', {
        name: 'Progress towards Two weeks in',
      }),
    ).toHaveAttribute('aria-valuenow', '9');
    expect(
      within(screen.getByRole('region', { name: 'Check-ins' })).getByText('36 of 50 check-ins'),
    ).toBeInTheDocument();
  });

  it('counts a goal that only has few check-ins for streaks but not for consistency', async () => {
    server.use(...handlers(http.get(`${API_URL}/goals`, () => HttpResponse.json([run]))));
    renderApp('/achievements');

    const consistency = within(await screen.findByRole('region', { name: 'Consistency' }));
    expect(consistency.getByText('0 of 70 %')).toBeInTheDocument();
  });

  it('invites the user to create a goal when there are none', async () => {
    server.use(...handlers(http.get(`${API_URL}/goals`, () => HttpResponse.json([]))));
    renderApp('/achievements');

    expect(await screen.findByText('No achievements yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create your first goal' })).toHaveAttribute(
      'href',
      '/goals',
    );
  });

  it('offers a retry when the goals cannot be loaded', async () => {
    let failing = true;
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals`, () =>
          failing ? apiError(500, 'Boom') : HttpResponse.json([read]),
        ),
      ),
    );
    renderApp('/achievements');

    expect(await screen.findByRole('alert')).toHaveTextContent('Boom');
    failing = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('region', { name: 'Streaks' })).toBeInTheDocument();
  });

  it('retries the stats that failed', async () => {
    let failing = true;
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals/g1/stats`, () =>
          failing
            ? apiError(500, 'Boom')
            : HttpResponse.json({
                currentStreak: 5,
                longestStreak: 9,
                completionRate: 82,
                totalCheckIns: 30,
              }),
        ),
      ),
    );
    renderApp('/achievements');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Some of your stats could not be loaded.',
    );
    failing = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('region', { name: 'Streaks' })).toBeInTheDocument();
  });
});
