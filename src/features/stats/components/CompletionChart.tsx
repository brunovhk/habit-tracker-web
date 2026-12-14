import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import {
  CHART_COLORS,
  NARROW_QUERY,
  chartHeight,
  formatGoalTick,
  formatPercent,
} from './chart-theme';

export interface CompletionDatum {
  id: string;
  goal: string;
  /** 0 to 100. */
  rate: number;
}

/** Completion rate per goal, ranked from highest to lowest, in a single hue. */
export function CompletionChart({ data }: { data: readonly CompletionDatum[] }) {
  const ranked = [...data].sort((a, b) => b.rate - a.rate);

  const narrow = useMediaQuery(NARROW_QUERY);

  return (
    <figure>
      <div
        role="img"
        aria-label="Bar chart of the completion rate of each goal, from highest to lowest. The same numbers are in the table below."
        style={{ height: chartHeight(ranked.length, 1) }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={ranked}
            layout="vertical"
            margin={{ top: 4, right: 16, bottom: 4, left: 0 }}
          >
            <CartesianGrid horizontal={false} stroke={CHART_COLORS.grid} />
            <XAxis
              type="number"
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tick={{ fill: CHART_COLORS.text, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              unit="%"
            />
            <YAxis
              type="category"
              dataKey="goal"
              width={narrow ? 92 : 130}
              tick={{ fill: CHART_COLORS.text, fontSize: 12 }}
              tickFormatter={(value: string) => formatGoalTick(value, narrow)}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip cursor={{ fill: '#f1f5f9' }} formatter={formatPercent} />
            <Bar
              isAnimationActive={false}
              dataKey="rate"
              name="Completion rate"
              fill={CHART_COLORS.accent}
              barSize={12}
              radius={[0, 4, 4, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* A table ignores width/height/overflow, so the visually hidden wrapper must be a div. */}
      <div className="sr-only">
        <table>
          <caption>Completion rate per goal</caption>
          <thead>
            <tr>
              <th scope="col">Goal</th>
              <th scope="col">Completion rate</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((row) => (
              <tr key={row.id}>
                <th scope="row">{row.goal}</th>
                <td>{row.rate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
