import { render, screen, within } from '@testing-library/react';
import { ActivityHeatmap } from './ActivityHeatmap';

// 2026-12-01 is a Tuesday.
const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'];
const activity = new Map([
  ['2026-12-01', { done: 2, total: 2 }],
  ['2026-12-02', { done: 1, total: 2 }],
  ['2026-12-03', { done: 0, total: 2 }],
  ['2026-12-04', { done: 0, total: 0 }],
]);
const months = [{ month: '2026-12', done: 3, possible: 6, rate: 50 }];

describe('ActivityHeatmap', () => {
  it('names the heatmap and repeats it in a table by month', () => {
    render(<ActivityHeatmap days={days} activity={activity} months={months} checkIns={3} />);

    expect(
      screen.getByRole('img', { name: /3 check-ins in 1 month.*table below/ }),
    ).toBeInTheDocument();
    const table = within(screen.getByRole('table', { name: 'Check-ins and completion by month' }));
    expect(table.getByRole('row', { name: 'December 2026 3 50%' })).toBeInTheDocument();
  });

  it('shades each day by the goals checked in, and says it on hover', () => {
    const { container } = render(
      <ActivityHeatmap days={days} activity={activity} months={months} checkIns={3} />,
    );

    const cell = (day: string) =>
      container.querySelector(`[title^="${day}"]`) ?? container.querySelector(`[title*="${day}"]`);
    expect(cell('Tuesday, December 1, 2026')).toHaveClass('bg-indigo-700');
    expect(cell('Wednesday, December 2, 2026')).toHaveClass('bg-indigo-400');
    expect(cell('Thursday, December 3, 2026')).toHaveClass('bg-slate-100');
    expect(cell('Friday, December 4, 2026')).toHaveClass('bg-slate-50');
    expect(cell('Tuesday, December 1, 2026')).toHaveAttribute(
      'title',
      'Tuesday, December 1, 2026: 2 of 2 goals',
    );
  });

  it('puts the first day on its weekday column and labels the month', () => {
    const { container } = render(
      <ActivityHeatmap days={days} activity={activity} months={months} checkIns={3} />,
    );

    // A Tuesday is the third row (Sunday first).
    expect(container.querySelector('[title^="Tuesday, December 1"]')).toHaveStyle({
      gridColumn: '1',
      gridRow: '3',
    });
    expect(screen.getByText('Dec')).toBeInTheDocument();
  });

  it('lights lightly when less than half of the goals were done', () => {
    const light = new Map([['2026-12-01', { done: 1, total: 3 }]]);
    const { container } = render(
      <ActivityHeatmap days={['2026-12-01']} activity={light} months={months} checkIns={1} />,
    );

    expect(container.querySelector('[title^="Tuesday"]')).toHaveClass('bg-indigo-200');
  });
});
