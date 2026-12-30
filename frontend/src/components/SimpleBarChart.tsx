import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

// Chart colors come from the theme variables in index.css, so charts follow light / dark mode.
const css = (name: string) => `rgb(var(--chart-${name}))`;
/** Fixed series order: blue, purple, teal, green, gray. All five are visible on both backgrounds. */
export const PALETTE = [css('blue'), css('purple'), css('teal'), css('green'), css('gray')];
/** Line charts: the first series is solid, the others dashed. */
export const SERIES = [css('blue'), css('purple'), css('teal'), css('green')];
export const AXIS = { fontSize: 12, fill: 'rgb(var(--muted))' };
export const GRID = 'rgb(var(--border))';
export const tooltipProps = {
  cursor: { fill: 'rgb(var(--text) / 0.04)' },
  contentStyle: {
    borderRadius: 8,
    border: '1px solid rgb(var(--border))',
    background: 'rgb(var(--surface))',
    fontSize: 12,
    boxShadow: '0 4px 16px rgb(0 0 0 / 0.12)',
    padding: '6px 10px',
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
 * Single-series bar chart with rounded bars. `colorful` gives every bar the next palette color
 * (template "Traffic by Device"); otherwise one hue, and a highlighted bar keeps it while the others fade.
 */
export default function SimpleBarChart({
  data,
  valueLabel,
  format,
  axisFormat,
  onSelect,
  height = 220,
  colorful = false,
}: {
  data: BarDatum[];
  valueLabel: string;
  format: (v: number) => string;
  axisFormat?: (v: number) => string; // defaults to `format`
  onSelect?: (d: BarDatum) => void;
  height?: number;
  colorful?: boolean;
}) {
  const anyHighlight = data.some((d) => d.highlight);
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
            maxBarSize={28}
            isAnimationActive={false}
            cursor={onSelect ? 'pointer' : undefined}
            onClick={(d: unknown) => onSelect?.(d as BarDatum)}
          >
            {data.map((d, i) => (
              <Cell key={d.key} fill={colorful ? PALETTE[i % PALETTE.length] : PALETTE[0]} fillOpacity={anyHighlight && !d.highlight ? 0.35 : 1} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
