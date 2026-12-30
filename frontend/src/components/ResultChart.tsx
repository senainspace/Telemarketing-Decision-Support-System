import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { BiAskResponse } from '../api/types';
import { AXIS, GRID, PALETTE, SERIES, tooltipProps } from './SimpleBarChart';

export default function ResultChart({ result }: { result: BiAskResponse }) {
  const { chart, columns, rows } = result;
  if (chart.type === 'none' || chart.type === 'table' || !chart.x || chart.y.length === 0 || rows.length === 0) return null;

  const data = rows.map((r) => Object.fromEntries(columns.map((c, i) => [c, r[i]])));
  const x = chart.x;
  const ys = chart.y.slice(0, SERIES.length);
  const legend = <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} formatter={(v: string) => <span style={{ color: 'rgb(var(--text) / 0.82)' }}>{v}</span>} />;

  return (
    <div className="h-56 w-full" role="img" aria-label={`${ys.join(', ')} by ${x}`}>
      <ResponsiveContainer width="100%" height="100%">
        {chart.type === 'pie' ? (
          <PieChart>
            <Tooltip {...tooltipProps} />
            {legend}
            <Pie data={data} dataKey={ys[0]} nameKey={x} innerRadius="52%" outerRadius="78%" stroke="rgb(var(--surface))" strokeWidth={3} cornerRadius={6} paddingAngle={2} labelLine={false} isAnimationActive={false}>
              {data.map((_, i) => (
                <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </Pie>
          </PieChart>
        ) : chart.type === 'line' ? (
          <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey={x} tick={AXIS} axisLine={false} tickLine={false} />
            <YAxis tick={AXIS} axisLine={false} tickLine={false} />
            <Tooltip {...tooltipProps} cursor={{ stroke: 'rgb(var(--text) / 0.2)' }} />
            {ys.length > 1 && legend}
            {ys.map((y, i) => (
              <Line key={y} type="linear" dataKey={y} stroke={SERIES[i]} strokeWidth={2} strokeDasharray={i === 0 ? undefined : '4 4'} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
            ))}
          </LineChart>
        ) : (
          <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap={rows.length > 6 ? '20%' : '35%'}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis
              dataKey={x}
              tick={AXIS}
              axisLine={false}
              tickLine={false}
              interval={0}
              angle={rows.length > 8 ? -30 : 0}
              textAnchor={rows.length > 8 ? 'end' : 'middle'}
              height={rows.length > 8 ? 48 : 24}
            />
            <YAxis tick={AXIS} axisLine={false} tickLine={false} />
            <Tooltip {...tooltipProps} />
            {ys.length > 1 && legend}
            {ys.map((y, i) => (
              <Bar key={y} dataKey={y} fill={PALETTE[i]} radius={[8, 8, 8, 8]} maxBarSize={28} isAnimationActive={false} />
            ))}
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
