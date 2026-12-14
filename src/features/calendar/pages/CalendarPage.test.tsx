import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, type HttpHandler } from 'msw';
import type { CheckIn } from '@/features/check-ins/schemas/check-in.schemas';
import { API_URL, apiError, makeCheckIn, makeGoal, signedInHandlers } from '@/test/api';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

// Noon in São Paulo on a Monday, so "today" never depends on when the tests run.
const NOW = new Date('2026-12-14T15:00:00Z');
const read = makeGoal({
  id: 'g1',
  title: 'Read for 20 minutes',
  createdAt: '2026-11-20T12:00:00.000Z',
});
const run = makeGoal({ id: 'g2', title: 'Run 5 km', createdAt: '2026-12-08T12:00:00.000Z' });

let readDecember: CheckIn[] = [];

function handlers(...overrides: HttpHandler[]) {
  return [
    ...overrides,
    ...signedInHandlers(),
    http.get(`${API_URL}/goals`, () => HttpResponse.json([read, run])),
    http.get(`${API_URL}/goals/g1/check-ins`, ({ request }) => {
      const month = new URL(request.url).searchParams.get('month');
      return HttpResponse.json(
        month === '2026-12'
          ? readDecember
          : [makeCheckIn({ id: 'c0', goalId: 'g1', date: '2026-11-25' })],
      );
    }),
    http.get(`${API_URL}/goals/g2/check-ins`, () =>
      HttpResponse.json([makeCheckIn({ id: 'c3', goalId: 'g2', date: '2026-12-09' })]),
    ),
  ];
}

async function openCalendar() {
  renderApp('/calendar');
  return screen.findByRole('grid', { name: 'Check-ins of all goals' });
}

describe('CalendarPage', () => {
  beforeEach(() => {
    readDecember = [
      makeCheckIn({ id: 'c1', goalId: 'g1', date: '2026-12-09', note: 'Chapter 3' }),
      makeCheckIn({ id: 'c2', goalId: 'g1', date: '2026-12-10' }),
    ];
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows how many goals were checked in on each day', async () => {
    server.use(...handlers());
    const grid = await openCalendar();

    expect(
      await within(grid).findByRole('button', { name: /December 9, 2026: 2 of 2 goals/ }),
    ).toBeInTheDocument();
    expect(
      within(grid).getByRole('button', { name: /December 10, 2026: 1 of 2 goals/ }),
    ).toBeInTheDocument();
    // Run 5 km did not exist yet on December 3.
    expect(
      within(grid).getByRole('button', { name: /December 3, 2026: 0 of 1 goals/ }),
    ).toBeInTheDocument();
    expect(
      within(grid).getByRole('button', { name: /December 20, 2026: upcoming/ }),
    ).toBeInTheDocument();
  });

  it('lists the goals of a day with their notes when it is picked', async () => {
    server.use(...handlers());
    const grid = await openCalendar();

    await userEvent.click(await within(grid).findByRole('button', { name: /December 9, 2026/ }));

    const panel = screen.getByRole('region', { name: 'Wednesday, December 9, 2026' });
    expect(within(panel).getByText('2 of 2 goals checked in')).toBeInTheDocument();
    expect(within(panel).getByText(/Chapter 3/)).toBeInTheDocument();
    expect(
      within(panel).getByRole('button', { name: 'Undo check-in for Run 5 km' }),
    ).toBeInTheDocument();
  });

  it('checks in today with a note and lets the server decide the day', async () => {
    let body: unknown;
    server.use(
      ...handlers(
        http.post(`${API_URL}/goals/g1/check-ins`, async ({ request }) => {
          body = await request.json();
          const saved = makeCheckIn({ id: 'new', goalId: 'g1', date: '2026-12-14' });
          readDecember = [...readDecember, saved];
          return HttpResponse.json(saved, { status: 201 });
        }),
      ),
    );
    await openCalendar();
    const panel = await screen.findByRole('region', { name: 'Monday, December 14, 2026' });

    await userEvent.type(
      within(panel).getByLabelText('Note for Read for 20 minutes'),
      'Two chapters',
    );
    await userEvent.click(
      within(panel).getByRole('button', { name: 'Check in Read for 20 minutes' }),
    );

    await waitFor(() => {
      expect(body).toEqual({ note: 'Two chapters' });
    });
    expect(await within(panel).findByText('1 of 2 goals checked in')).toBeInTheDocument();
  });

  it('checks in on a past day by sending that day', async () => {
    let body: unknown;
    server.use(
      ...handlers(
        http.post(`${API_URL}/goals/g1/check-ins`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json(makeCheckIn({ goalId: 'g1', date: '2026-12-11' }), {
            status: 201,
          });
        }),
      ),
    );
    const grid = await openCalendar();
    await userEvent.click(await within(grid).findByRole('button', { name: /December 11, 2026/ }));
    const panel = screen.getByRole('region', { name: 'Friday, December 11, 2026' });

    await userEvent.click(
      within(panel).getByRole('button', { name: 'Check in Read for 20 minutes' }),
    );

    await waitFor(() => {
      expect(body).toEqual({ date: '2026-12-11' });
    });
  });

  it('undoes a check-in', async () => {
    let deleted = '';
    server.use(
      ...handlers(
        http.delete(`${API_URL}/goals/g1/check-ins/:date`, ({ params }) => {
          deleted = String(params.date);
          readDecember = readDecember.filter((checkIn) => checkIn.date !== deleted);
          return new HttpResponse(null, { status: 204 });
        }),
      ),
    );
    const grid = await openCalendar();
    await userEvent.click(await within(grid).findByRole('button', { name: /December 10, 2026/ }));
    const panel = screen.getByRole('region', { name: 'Thursday, December 10, 2026' });

    await userEvent.click(
      within(panel).getByRole('button', { name: 'Undo check-in for Read for 20 minutes' }),
    );

    await waitFor(() => {
      expect(deleted).toBe('2026-12-10');
    });
    expect(await within(panel).findByText('0 of 2 goals checked in')).toBeInTheDocument();
  });

  it('moves between months and stops at the first month of the goals', async () => {
    server.use(...handlers());
    const grid = await openCalendar();
    await within(grid).findByRole('button', { name: /December 9, 2026/ });

    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));

    expect(await screen.findByRole('heading', { name: 'November 2026' })).toBeInTheDocument();
    expect(
      await within(screen.getByRole('grid')).findByRole('button', {
        name: /November 25, 2026: 1 of 1 goals/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeDisabled();
  });

  it('moves between days with the arrow keys', async () => {
    server.use(...handlers());
    const grid = await openCalendar();
    const today = await within(grid).findByRole('button', { name: /December 14, 2026/ });

    today.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(within(grid).getByRole('button', { name: /December 15, 2026/ })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(within(grid).getByRole('button', { name: /December 8, 2026/ })).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(within(grid).getByRole('button', { name: /December 31, 2026/ })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(within(grid).getByRole('button', { name: /December 1, 2026/ })).toHaveFocus();
  });

  it('explains a day that no goal counted on', async () => {
    server.use(...handlers());
    const grid = await openCalendar();

    await userEvent.click(await within(grid).findByRole('button', { name: /December 20, 2026/ }));

    expect(screen.getByText(/No goal counted on this day/)).toBeInTheDocument();
  });

  it('invites the user to create a goal when there are none', async () => {
    server.use(...handlers(http.get(`${API_URL}/goals`, () => HttpResponse.json([]))));
    renderApp('/calendar');

    expect(await screen.findByText('Nothing to show yet')).toBeInTheDocument();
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
    renderApp('/calendar');

    expect(await screen.findByRole('alert')).toHaveTextContent('Boom');
    failing = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('grid', { name: 'Check-ins of all goals' })).toBeInTheDocument();
  });

  it('warns when some check-ins fail and retries them', async () => {
    let failing = true;
    server.use(
      ...handlers(
        http.get(`${API_URL}/goals/g2/check-ins`, () =>
          failing ? apiError(500, 'Boom') : HttpResponse.json([]),
        ),
      ),
    );
    await openCalendar();

    expect(await screen.findByText('Some check-ins could not be loaded.')).toBeInTheDocument();
    failing = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(() => {
      expect(screen.queryByText('Some check-ins could not be loaded.')).not.toBeInTheDocument();
    });
  });
});
