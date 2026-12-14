import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { API_URL, apiError, makeCheckIn } from '@/test/api';
import { createWrapper } from '@/test/query';
import { server } from '@/test/server';
import { CheckInHeatmap } from './CheckInHeatmap';

const GOAL = 'goal-1';

function renderHeatmap(overrides: Partial<Parameters<typeof CheckInHeatmap>[0]> = {}) {
  return render(
    <CheckInHeatmap
      goalId={GOAL}
      timezone="UTC"
      createdAt="2026-10-15T12:00:00.000Z"
      {...overrides}
    />,
    { wrapper: createWrapper() },
  );
}

function checkInsFor(byMonth: Record<string, ReturnType<typeof makeCheckIn>[]>) {
  return http.get(`${API_URL}/goals/${GOAL}/check-ins`, ({ request }) =>
    HttpResponse.json(byMonth[new URL(request.url).searchParams.get('month') ?? ''] ?? []),
  );
}

beforeEach(() => {
  // 2026-12-13 15:00 UTC. Only Date is faked so timers and network keep working.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-13T15:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('CheckInHeatmap', () => {
  it('keeps upcoming day numbers readable (slate-500 on white is 4.76:1, slate-400 was 2.56:1)', async () => {
    server.use(checkInsFor({}));
    renderHeatmap();

    const upcoming = await screen.findByRole('gridcell', {
      name: 'Monday, December 14, 2026: upcoming',
    });

    expect(upcoming).toHaveClass('text-slate-500');
    expect(upcoming).not.toHaveClass('text-slate-400');
  });

  it('does not call past days missed while the month is still loading', async () => {
    server.use(
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return HttpResponse.json([makeCheckIn({ date: '2026-12-02' })]);
      }),
    );
    renderHeatmap();

    const pending = screen.getByRole('gridcell', { name: 'Wednesday, December 2, 2026: loading' });
    expect(pending).toHaveAttribute('data-state', 'loading');
    // Future days are known without data.
    expect(
      screen.getByRole('gridcell', { name: 'Monday, December 14, 2026: upcoming' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Loading check-ins…');

    expect(
      await screen.findByRole('gridcell', { name: 'Wednesday, December 2, 2026: checked in' }),
    ).toHaveAttribute('data-state', 'checked');
  });

  it('draws the current month and marks checked, missed and upcoming days', async () => {
    server.use(
      checkInsFor({
        '2026-12': [
          makeCheckIn({ date: '2026-12-01', note: 'Chapter 3' }),
          makeCheckIn({ id: 'c2', date: '2026-12-13' }),
        ],
      }),
    );
    renderHeatmap();

    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument();
    const checked = await screen.findByRole('gridcell', {
      name: 'Tuesday, December 1, 2026: checked in. Note: Chapter 3',
    });
    expect(checked).toHaveAttribute('data-state', 'checked');
    expect(
      screen.getByRole('gridcell', { name: 'Wednesday, December 2, 2026: no check-in' }),
    ).toHaveAttribute('data-state', 'missed');
    expect(
      screen.getByRole('gridcell', { name: 'Monday, December 14, 2026: upcoming' }),
    ).toHaveAttribute('data-state', 'upcoming');
    expect(await screen.findByRole('status')).toHaveTextContent('2 check-ins this month');
  });

  it('follows the goal timezone when deciding what is upcoming', async () => {
    // 15:00 UTC is already Dec 14 in Kiritimati (UTC+14), still Dec 13 in Pago Pago.
    server.use(checkInsFor({}));
    renderHeatmap({ timezone: 'Pacific/Kiritimati' });

    expect(
      await screen.findByRole('gridcell', { name: 'Monday, December 14, 2026: no check-in' }),
    ).toHaveAttribute('data-state', 'missed');
    expect(
      screen.getByRole('gridcell', { name: 'Tuesday, December 15, 2026: upcoming' }),
    ).toBeInTheDocument();
  });

  it('navigates between months and stops at the goal creation month and today', async () => {
    const user = userEvent.setup();
    server.use(checkInsFor({ '2026-11': [makeCheckIn({ date: '2026-11-20' })], '2026-12': [] }));
    renderHeatmap({ createdAt: '2026-11-05T12:00:00.000Z' });
    const next = screen.getByRole('button', { name: 'Next month' });
    const previous = screen.getByRole('button', { name: 'Previous month' });

    expect(next).toBeDisabled();
    await user.click(previous);

    expect(screen.getByRole('heading', { name: 'November 2026' })).toBeInTheDocument();
    expect(
      await screen.findByRole('gridcell', { name: 'Friday, November 20, 2026: checked in' }),
    ).toBeInTheDocument();
    // Every November day is in the past, so none is upcoming.
    expect(screen.queryByRole('gridcell', { name: /upcoming/ })).not.toBeInTheDocument();
    expect(previous).toBeDisabled();
    expect(next).toBeEnabled();

    await user.click(next);
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument();
  });

  it('moves between days with the arrow keys, keeping a single tab stop', async () => {
    const user = userEvent.setup();
    server.use(checkInsFor({}));
    renderHeatmap();
    const today = await screen.findByRole('gridcell', { name: /Sunday, December 13, 2026/ });

    // Today is the entry point of the grid.
    expect(today).toHaveAttribute('tabindex', '0');
    expect(
      screen.getAllByRole('gridcell', { name: /2026/ }).filter((cell) => cell.tabIndex === 0),
    ).toHaveLength(1);

    today.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('gridcell', { name: /Monday, December 14, 2026/ })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('gridcell', { name: /Monday, December 21, 2026/ })).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowUp}');
    expect(screen.getByRole('gridcell', { name: /Sunday, December 13, 2026/ })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(screen.getByRole('gridcell', { name: /Tuesday, December 1, 2026/ })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('gridcell', { name: /Thursday, December 31, 2026/ })).toHaveFocus();
    // Going past the end of the month stays put.
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('gridcell', { name: /Thursday, December 31, 2026/ })).toHaveFocus();
    await user.keyboard('a');
    expect(screen.getByRole('gridcell', { name: /Thursday, December 31, 2026/ })).toHaveFocus();
  });

  it('describes each day in a tooltip that hover and focus can reveal', async () => {
    server.use(checkInsFor({}));
    renderHeatmap();

    const cell = await screen.findByRole('gridcell', {
      name: 'Wednesday, December 2, 2026: no check-in',
    });

    // The tooltip text sits in the cell (shown by CSS on hover and focus) and the cell itself is labelled.
    expect(cell).toHaveTextContent('Wednesday, December 2, 2026: no check-in');
  });

  it('reports a failed load and retries', async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      http.get(`${API_URL}/goals/${GOAL}/check-ins`, () => {
        calls += 1;
        return calls === 1
          ? apiError(500, 'Database is down')
          : HttpResponse.json([makeCheckIn({ date: '2026-12-02' })]);
      }),
    );
    renderHeatmap();

    expect(await screen.findByRole('alert')).toHaveTextContent('Database is down');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(() => {
      expect(
        screen.getByRole('gridcell', { name: /December 2, 2026: checked in/ }),
      ).toBeInTheDocument();
    });
  });
});
