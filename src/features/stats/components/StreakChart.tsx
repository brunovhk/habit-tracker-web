import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { CHART_COLORS, NARROW_QUERY, chartHeight, formatDays, formatGoalTick } from './chart-theme';

export interface StreakDatum {
  id: string;
  goal: string;
  current: number;
  longest: number;
}

/** Current streak (accent) against the longest streak ever (context), one pair of bars per goal. */
export function StreakChart({ data }: { data: readonly StreakDatum[] }) {
  const narrow = useMediaQuery(NARROW_QUERY);

  return (
    <figure>
      <div
        role="img"
        aria-label="Bar chart comparing the current and longest streak of each goal. The same numbers are in the table below."
        style={{ height: chartHeight(data.length, 2) }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={[...data]}
            layout="vertical"
            margin={{ top: 4, right: 16, bottom: 4, left: 0 }}
          >
            <CartesianGrid horizontal={false} stroke={CHART_COLORS.grid} />
            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fill: CHART_COLORS.text, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              unit=" d"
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
            <Tooltip cursor={{ fill: '#f1f5f9' }} formatter={formatDays} />
            <Legend
              iconType="square"
              wrapperStyle={{ fontSize: 12 }}
              formatter={(value: string) => <span className="text-slate-600">{value}</span>}
            />
            <Bar
              isAnimationActive={false}
              dataKey="current"
              name="Current streak"
              fill={CHART_COLORS.accent}
              barSize={10}
              radius={[0, 4, 4, 0]}
            />
            <Bar
              isAnimationActive={false}
              dataKey="longest"
              name="Longest streak"
              fill={CHART_COLORS.record}
              barSize={10}
              radius={[0, 4, 4, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* A table ignores width/height/overflow, so the visually hidden wrapper must be a div. */}
      <div className="sr-only">
        <table>
          <caption>Current and longest streak per goal, in days</caption>
          <thead>
            <tr>
              <th scope="col">Goal</th>
              <th scope="col">Current streak</th>
              <th scope="col">Longest streak</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.id}>
                <th scope="row">{row.goal}</th>
                <td>{row.current}</td>
                <td>{row.longest}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
