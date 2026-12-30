import { useQuery } from '@tanstack/react-query';
import { ChevronRight, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, queryKeys } from '../api/client';
import type { AgeGroup, Breakdown, Channel, DataSource, Overview as OverviewData } from '../api/types';
import SimpleBarChart, { AXIS, GRID, PALETTE, SERIES, tooltipProps } from '../components/SimpleBarChart';
import {
  BarList,
  BlockSkeleton,
  Card,
  EmptyRow,
  ICON,
  KpiCard,
  KpiRow,
  LegendItem,
  Page,
  PageTitle,
  QueryError,
  Segmented,
  Table,
  TableFooter,
  TextTabs,
  cellClass,
  fmtName,
  fmtNum,
  fmtPct,
  numCell,
  rowClass,
  usePagination,
} from '../components/ui';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const AGE_GROUPS: AgeGroup[] = ['17-25', '26-35', '36-45', '46-55', '56-65', '65+'];

type Metric = 'conversion' | 'contacts';
type Side = 'channel' | 'poutcome' | 'age' | 'job';
interface Drill {
  year?: number;
  quarter?: number;
}

const rate = (sales: number, contacts: number) => (contacts ? sales / contacts : 0);

/** Warehouse dashboard (fact_campaign_contact): KPIs, drill-down by year → quarter → month, breakdowns and segments. */
export default function Overview() {
  const { t } = useTranslation();
  const [source, setSource] = useState<DataSource>('all');
  const [channel, setChannel] = useState<Channel | undefined>();
  const [ageGroup, setAgeGroup] = useState<AgeGroup | undefined>();
  const [drill, setDrill] = useState<Drill>({});
  const [metric, setMetric] = useState<Metric>('conversion');
  const [side, setSide] = useState<Side>('channel');

  const filters = { source, channel, ageGroup, year: drill.year, quarter: drill.quarter };
  const overview = useQuery({ queryKey: queryKeys.overview(filters), queryFn: () => api.getOverview(filters), placeholderData: (prev) => prev });
  const d = overview.data;
  const k = d?.kpis;
  const empty = d !== undefined && d.kpis.totalCalls === 0;
  const filtered = !!(channel || ageGroup || drill.year);
  const monthLabel = (m: number) => t(`months.${MONTHS[m - 1]}`);

  const metricValue = (contacts: number, sales: number) => (metric === 'conversion' ? rate(sales, contacts) : contacts);
  const fmtMetric = (v: number) => (metric === 'conversion' ? fmtPct(v, 1) : fmtNum(v));
  const toRates = (rows: Breakdown[], label: (key: string) => string) =>
    rows.map((r) => ({ key: r.key, label: label(r.key), value: rate(r.sales, r.contacts), detail: t('overview.contactsCount', { value: fmtNum(r.contacts) }) }));

  const timelineBars = (d?.timeline ?? []).map((p) => ({
    key: String(p.key),
    label: d?.level === 'year' ? String(p.key) : d?.level === 'quarter' ? `Q${p.key}` : monthLabel(p.key),
    value: metricValue(p.contacts, p.sales),
    detail: metric === 'conversion' ? t('overview.contactsCount', { value: fmtNum(p.contacts) }) : t('overview.salesCount', { value: fmtNum(p.sales) }),
  }));

  return (
    <Page>
      <PageTitle
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Segmented<DataSource>
              value={source}
              onChange={setSource}
              options={[
                { value: 'all', label: t('overview.sourceAll') },
                { value: 'historical', label: t('overview.sourceHistorical') },
                { value: 'app', label: t('overview.sourceApp') },
              ]}
            />
            <select className="select" value={channel ?? ''} onChange={(e) => setChannel((e.target.value || undefined) as Channel | undefined)} aria-label={t('filters.channel')}>
              <option value="">{t('filters.allChannels')}</option>
              <option value="cellular">{t('common.cellular')}</option>
              <option value="telephone">{t('common.telephone')}</option>
            </select>
            <select className="select" value={ageGroup ?? ''} onChange={(e) => setAgeGroup((e.target.value || undefined) as AgeGroup | undefined)} aria-label={t('filters.ageGroup')}>
              <option value="">{t('filters.allAges')}</option>
              {AGE_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            {filtered && (
              <button
                type="button"
                className="btn-ghost h-7 px-2 text-xs"
                onClick={() => {
                  setChannel(undefined);
                  setAgeGroup(undefined);
                  setDrill({});
                }}
              >
                <RotateCcw size={14} strokeWidth={ICON.stroke} /> {t('filters.reset')}
              </button>
            )}
          </div>
        }
      >
        {t('nav.overview')}
      </PageTitle>

      {overview.error && !d ? (
        <Card>
          <QueryError error={overview.error} onRetry={() => overview.refetch()} />
        </Card>
      ) : (
        <>
          <KpiRow>
            <KpiCard label={t('overview.calls')} value={k && fmtNum(k.totalCalls)} variant="blue" />
            <KpiCard label={t('overview.subscriptions')} value={k && fmtNum(k.sales)} variant="indigo" />
            <KpiCard label={t('overview.conversion')} value={k && fmtPct(k.conversionRate, 2)} variant="blue" />
            <KpiCard label={t('overview.callsPerSale')} value={k && (k.sales ? fmtNum(k.callsPerSale, 1) : '–')} variant="indigo" />
          </KpiRow>

          <div className="grid gap-gap lg:grid-cols-[minmax(0,1fr)_340px]">
            {/* Drill-down: years → quarters → months */}
            <Card
              title={
                <span className="flex items-center gap-1">
                  <button type="button" className={`rounded-4 ${drill.year ? 'text-ink-40 hover:text-ink' : ''}`} onClick={() => setDrill({})}>
                    {t('overview.allYears')}
                  </button>
                  {drill.year && (
                    <>
                      <ChevronRight size={14} className="text-ink-20" />
                      <button type="button" className={`rounded-4 ${drill.quarter ? 'text-ink-40 hover:text-ink' : ''}`} onClick={() => setDrill({ year: drill.year })}>
                        {drill.year}
                      </button>
                    </>
                  )}
                  {drill.quarter && (
                    <>
                      <ChevronRight size={14} className="text-ink-20" />
                      <span>Q{drill.quarter}</span>
                    </>
                  )}
                </span>
              }
              right={
                <div className="flex items-center gap-3">
                  {d?.level !== 'month' && <span className="hidden text-xs text-ink-40 md:inline">{t('overview.drillHint')}</span>}
                  <Segmented<Metric>
                    value={metric}
                    onChange={setMetric}
                    options={[
                      { value: 'conversion', label: t('overview.conversion') },
                      { value: 'contacts', label: t('overview.calls') },
                    ]}
                  />
                </div>
              }
            >
              {!d ? (
                <BlockSkeleton height={240} />
              ) : empty ? (
                <NoCalls />
              ) : (
                <SimpleBarChart
                  data={timelineBars}
                  valueLabel={metric === 'conversion' ? t('overview.conversion') : t('overview.calls')}
                  format={fmtMetric}
                  axisFormat={(v) => (metric === 'conversion' ? fmtPct(v) : fmtNum(v))}
                  height={240}
                  colorful
                  onSelect={
                    d.level === 'month'
                      ? undefined
                      : (bar) => setDrill(d.level === 'year' ? { year: Number(bar.key) } : { year: drill.year, quarter: Number(bar.key) })
                  }
                />
              )}
            </Card>

            <Card title={t('overview.conversionBy')}>
              <TextTabs<Side>
                size="sm"
                value={side}
                onChange={setSide}
                options={[
                  { value: 'channel', label: t('overview.tabChannel') },
                  { value: 'poutcome', label: t('overview.tabOutcome') },
                  { value: 'age', label: t('overview.tabAge') },
                  { value: 'job', label: t('overview.tabJob') },
                ]}
              />
              {/* the list scrolls inside, so the card is as tall as the chart next to it */}
              <div className="relative min-h-[200px] flex-1">
                <div className="absolute inset-0 overflow-y-auto pr-1">
                  {!d ? (
                    <BlockSkeleton height={200} />
                  ) : empty ? (
                    <NoCalls />
                  ) : (
                    <BarList
                      items={
                        side === 'channel'
                          ? toRates(d.byChannel, (key) => t(`common.${key}`))
                          : side === 'poutcome'
                            ? toRates(d.byPreviousOutcome, (key) => t(`card.poutcome.${key}`))
                            : side === 'age'
                              ? toRates(d.byAgeGroup, (key) => key)
                              : toRates(d.byJob, fmtName).sort((x, y) => y.value - x.value)
                      }
                      format={(v) => fmtPct(v, 1)}
                    />
                  )}
                </div>
              </div>
            </Card>
          </div>

          <div className="grid gap-gap lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <MonthlyByYear data={d} empty={empty} monthLabel={monthLabel} />
            <Card title={t('overview.byAge')}>
              {!d ? (
                <BlockSkeleton height={220} />
              ) : empty ? (
                <NoCalls />
              ) : (
                <SimpleBarChart data={toRates(d.byAgeGroup, (key) => key)} valueLabel={t('overview.conversion')} format={(v) => fmtPct(v, 1)} axisFormat={(v) => fmtPct(v)} colorful />
              )}
            </Card>
          </div>

          <div className="grid gap-gap lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <Card title={t('overview.byJob')}>{!d ? <BlockSkeleton height={220} /> : empty ? <NoCalls /> : <JobDonut rows={d.byJob} />}</Card>
            <TopSegments rows={d?.topSegments} />
          </div>
        </>
      )}
    </Page>
  );
}

function NoCalls() {
  const { t } = useTranslation();
  return <p className="py-10 text-center text-xs text-ink-40">{t('app.noCallsYet')}</p>;
}

/** Conversion by calendar month, one line per year (the first solid, the others dashed). */
function MonthlyByYear({ data, empty, monthLabel }: { data?: OverviewData; empty: boolean; monthLabel: (m: number) => string }) {
  const { t } = useTranslation();
  const years = useMemo(() => [...new Set((data?.periods ?? []).map((p) => p.year))].sort(), [data]);
  const rows = useMemo(
    () =>
      MONTHS.map((_, i) => {
        const row: Record<string, number | string | null> = { label: monthLabel(i + 1) };
        for (const y of years) {
          const p = data?.periods.find((x) => x.year === y && x.month === i + 1);
          row[String(y)] = p ? rate(p.sales, p.contacts) : null;
        }
        return row;
      }),
    [data, years, monthLabel],
  );

  return (
    <Card
      title={t('overview.conversionByMonth')}
      right={
        <span className="flex flex-wrap items-center gap-3">
          {years.map((y, i) => (
            <LegendItem key={y} color={SERIES[i % SERIES.length]} label={y} shape="line" dashed={i > 0} />
          ))}
        </span>
      }
    >
      {!data ? (
        <BlockSkeleton height={220} />
      ) : empty ? (
        <NoCalls />
      ) : (
        <div className="h-[220px] w-full" role="img" aria-label={t('overview.conversionByMonth')}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} width={48} tickFormatter={(v: number) => fmtPct(v)} />
              <Tooltip {...tooltipProps} cursor={{ stroke: 'rgb(var(--border))' }} formatter={(v: number) => fmtPct(v, 1)} />
              {years.map((y, i) => (
                <Line
                  key={y}
                  type="monotone"
                  dataKey={String(y)}
                  name={String(y)}
                  stroke={SERIES[i % SERIES.length]}
                  strokeWidth={2}
                  strokeDasharray={i === 0 ? undefined : '5 5'}
                  dot={{ r: 2 }}
                  activeDot={{ r: 4 }}
                  connectNulls
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

/** Calls by job: the four largest jobs and a grey "Other" slice. */
function JobDonut({ rows }: { rows: Breakdown[] }) {
  const { t } = useTranslation();
  const total = rows.reduce((s, r) => s + r.contacts, 0);
  const top = rows.slice(0, 4);
  const other = rows.slice(4).reduce((s, r) => s + r.contacts, 0);
  const data = [...top.map((r) => ({ name: fmtName(r.key), value: r.contacts })), ...(other ? [{ name: t('overview.otherJobs'), value: other }] : [])];

  return (
    <div className="flex h-[220px] items-center gap-6">
      <div className="h-full min-w-0 flex-1" role="img" aria-label={t('overview.byJob')}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip {...tooltipProps} formatter={(v: number) => `${fmtNum(v)} · ${fmtPct(v / total, 1)}`} />
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" stroke="rgb(var(--surface))" strokeWidth={3} cornerRadius={6} paddingAngle={2} isAnimationActive={false}>
              {data.map((_, i) => (
                <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="flex w-44 shrink-0 flex-col gap-2">
        {data.map((r, i) => (
          <li key={r.name} className="flex items-center justify-between gap-3">
            <LegendItem color={PALETTE[i % PALETTE.length]} label={<span className="text-label capitalize">{r.name}</span>} />
            <span className="text-xs tabular-nums">{fmtPct(r.value / total, 1)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The 10 best converting job × age group segments (at least 100 calls). */
function TopSegments({ rows }: { rows?: OverviewData['topSegments'] }) {
  const { t } = useTranslation();
  const paging = usePagination(rows ?? [], 5);
  return (
    <Card title={t('overview.topSegments')} right={<span className="text-xs text-ink-40">{t('overview.topSegmentsHint')}</span>}>
      {!rows ? (
        <BlockSkeleton height={200} />
      ) : (
        <Table
          head={[
            '#',
            t('columns.job'),
            t('columns.ageGroup'),
            { label: t('columns.calls'), num: true },
            { label: t('overview.subscriptions'), num: true },
            { label: t('columns.conversion'), num: true },
          ]}
        >
          {paging.pageItems.map((s, i) => (
            <tr key={`${s.job}-${s.ageGroup}`} className={rowClass()}>
              <td className={`${cellClass} tabular-nums text-ink-40`}>{(paging.page - 1) * paging.pageSize + i + 1}</td>
              <td className={`${cellClass} capitalize`}>{fmtName(s.job)}</td>
              <td className={cellClass}>{s.ageGroup}</td>
              <td className={numCell}>{fmtNum(s.contacts)}</td>
              <td className={numCell}>{fmtNum(s.sales)}</td>
              <td className={`${numCell} font-semibold`}>{fmtPct(rate(s.sales, s.contacts), 1)}</td>
            </tr>
          ))}
          {rows.length === 0 && <EmptyRow colSpan={6}>{t('overview.noSegments')}</EmptyRow>}
        </Table>
      )}
      <TableFooter {...paging} />
    </Card>
  );
}
