import { render, screen, within } from '@testing-library/react';
import { cloneElement, type ReactElement } from 'react';
import { RateColumnChart } from './RateColumnChart';

vi.mock('recharts', async (importOriginal) => {
  const recharts = await importOriginal<Record<string, unknown>>();
  return {
    ...recharts,
    ResponsiveContainer: ({
      children,
    }: {
      children: ReactElement<{ width?: number; height?: number }>;
    }) => cloneElement(children, { width: 600, height: 300 }),
  };
});

const data = [
  { id: '1', label: 'Mon', rate: 75, possible: 4 },
  { id: '2', label: 'Tue', rate: 0, possible: 0 },
  { id: '3', label: 'Wed', rate: 50, possible: 2 },
];

describe('RateColumnChart', () => {
  it('describes the chart and gives the same numbers in a table', () => {
    render(
      <RateColumnChart
        data={data}
        title="Completion rate by weekday"
        rowLabel="Weekday"
        bestId="1"
      />,
    );

    expect(
      screen.getByRole('img', { name: /Completion rate by weekday.*table below/ }),
    ).toBeInTheDocument();
    const table = within(screen.getByRole('table', { name: 'Completion rate by weekday' }));
    expect(table.getByRole('columnheader', { name: 'Weekday' })).toBeInTheDocument();
    expect(table.getByRole('row', { name: 'Mon 75%' })).toBeInTheDocument();
    expect(table.getByRole('row', { name: 'Wed 50%' })).toBeInTheDocument();
  });

  it('does not claim a rate for a column where nothing counted', () => {
    render(<RateColumnChart data={data} title="Completion rate by weekday" rowLabel="Weekday" />);

    expect(screen.getByRole('row', { name: 'Tue No data' })).toBeInTheDocument();
  });

  it('draws the best column in amber and the others in indigo', () => {
    const { container } = render(
      <RateColumnChart
        data={data}
        title="Completion rate by weekday"
        rowLabel="Weekday"
        bestId="1"
      />,
    );

    const fills = [...container.querySelectorAll('.recharts-bar-rectangle path')].map((path) =>
      path.getAttribute('fill'),
    );
    expect(fills).toContain('#d97706');
    expect(fills).toContain('#4f46e5');
  });
});
