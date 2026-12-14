import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHART_COLORS, formatPercent } from '@/features/stats/components/chart-theme';

export interface RateDatum {
  id: string;
  label: string;
  /** 0 to 100. */
  rate: number;
  /** The share of goal-days is only meaningful when something counted. */
  possible: number;
}

interface RateColumnChartProps {
  data: readonly RateDatum[];
  /** What the chart says, for the accessible name and the table. */
  title: string;
  /** The label of the first table column. */
  rowLabel: string;
  /** The column to mark in amber, as the best one. */
  bestId?: string | undefined;
}

/** Completion rate as columns in a single hue, with the best one in amber. */
export function RateColumnChart({ data, title, rowLabel, bestId }: RateColumnChartProps) {
  // Both series sit in the same slot of each column; only one of them has a value.
  const columns = data.map((datum) =>
    datum.id === bestId
      ? { ...datum, rate: undefined, best: datum.rate }
      : { ...datum, best: undefined },
  );
  return (
    <figure>
      <div
        role="img"
        aria-label={`Column chart: ${title}. The same numbers are in the table below.`}
        className="h-56"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={columns} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
            <XAxis
              dataKey="label"
              tick={{ fill: CHART_COLORS.text, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tick={{ fill: CHART_COLORS.text, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              unit="%"
            />
            <Tooltip cursor={{ fill: '#f1f5f9' }} formatter={formatPercent} />
            {/* The best column is its own series so it can wear the amber of records. */}
            <Bar
              dataKey="rate"
              stackId="rate"
              isAnimationActive={false}
              name="Completion rate"
              fill={CHART_COLORS.accent}
              maxBarSize={28}
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="best"
              stackId="rate"
              isAnimationActive={false}
              name="Completion rate"
              fill={CHART_COLORS.record}
              maxBarSize={28}
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">{rowLabel}</th>
              <th scope="col">Completion rate</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.id}>
                <th scope="row">{row.label}</th>
                <td>{row.possible === 0 ? 'No data' : `${String(row.rate)}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
