import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

// Chart colors come from the theme variables in index.css, so charts follow light / dark mode.
const css = (name: string) => `rgb(var(--chart-${name}))`;
/** Fixed series order: lime for the main series, then neutral greys from strong to faint. */
export const PALETTE = [css('1'), css('2'), css('3'), css('4'), css('5')];
/** Line charts: the first series is solid, the others have their own dash, so the greys are easy to tell apart. */
export const SERIES = PALETTE.slice(0, 4);
export const DASHES = [undefined, '6 4', '2 4', '10 4 2 4'];
export const AXIS = { fontSize: 12, fill: 'rgb(var(--muted))' };
export const GRID = 'rgb(var(--text) / 0.08)';
export const tooltipProps = {
  cursor: { fill: 'rgb(var(--text) / 0.04)' },
  contentStyle: {
    borderRadius: 14,
    border: '1px solid rgb(var(--border))',
    background: 'rgb(var(--surface-2))',
    fontSize: 12,
    padding: '8px 12px',
  },
  labelStyle: { color: 'rgb(var(--text))', marginBottom: 2, fontWeight: 600 },
  itemStyle: { color: 'rgb(var(--text) / 0.8)', padding: 0 },
};

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  detail?: string; // extra tooltip line, e.g. "1,234 calls"
  highlight?: boolean;
}

/**
 * Single-series bar chart with rounded bars. `emphasizeMax` keeps lime for the largest bar
 * and draws the others grey; otherwise all are lime, and a highlighted bar keeps it while the others fade.
 */
export default function SimpleBarChart({
  data,
  valueLabel,
  format,
  axisFormat,
  onSelect,
  height = 220,
  emphasizeMax = false,
}: {
  data: BarDatum[];
  valueLabel: string;
  format: (v: number) => string;
  axisFormat?: (v: number) => string; // defaults to `format`
  onSelect?: (d: BarDatum) => void;
  height?: number;
  emphasizeMax?: boolean;
}) {
  const anyHighlight = data.some((d) => d.highlight);
  const max = Math.max(...data.map((d) => d.value));
  return (
    <div style={{ height }} className="w-full" role="img" aria-label={valueLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }} barCategoryGap={data.length > 6 ? '28%' : '40%'}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} interval={0} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} tickFormatter={axisFormat ?? format} width={44} />
          <Tooltip
            {...tooltipProps}
            formatter={(v: number, _n, item) => [format(v), (item?.payload as BarDatum)?.detail ? `${valueLabel} · ${(item.payload as BarDatum).detail}` : valueLabel]}
          />
          <Bar
            dataKey="value"
            radius={[8, 8, 8, 8]}
            maxBarSize={36}
            isAnimationActive={false}
            cursor={onSelect ? 'pointer' : undefined}
            onClick={(d: unknown) => onSelect?.(d as BarDatum)}
          >
            {data.map((d) => (
              <Cell key={d.key} fill={emphasizeMax && d.value < max ? PALETTE[3] : PALETTE[0]} fillOpacity={anyHighlight && !d.highlight ? 0.35 : 1} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
