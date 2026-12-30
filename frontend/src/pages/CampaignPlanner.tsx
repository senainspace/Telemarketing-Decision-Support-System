import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, queryKeys } from '../api/client';
import { AXIS, GRID, SERIES, tooltipProps } from '../components/SimpleBarChart';
import { BlockSkeleton, Card, KpiCard, KpiRow, LegendItem, Page, PageTitle, QueryError, fmtNum, fmtPct } from '../components/ui';

const POINTS = 100; // points drawn on each chart
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * "How many leads should we call?" Replays the campaign with its real outcomes: the first N leads in
 * model order against N random leads, with the profit for the given call cost and sale value.
 */
export default function CampaignPlanner() {
  const { t } = useTranslation();
  const planner = useQuery({ queryKey: queryKeys.planner, queryFn: api.getPlanner });
  const d = planner.data;
  const [callsInput, setCalls] = useState<number>();
  const [saleValue, setSaleValue] = useState(20);
  const [callCost, setCallCost] = useState(8);

  const leads = d?.leads ?? 0;
  const baseRate = leads ? d!.totalSales / leads : 0;
  const calls = clamp(callsInput ?? Math.round(leads / 2), Math.min(1, leads), leads);
  const salesAt = (n: number) => (n > 0 && d ? d.sales[n - 1] : 0);
  const profit = (sales: number, n: number) => sales * saleValue - n * callCost;

  const best = useMemo(() => {
    let at = 0;
    (d?.sales ?? []).forEach((s, i) => {
      const before = at ? d!.sales[at - 1] : 0;
      if (s * saleValue - (i + 1) * callCost > before * saleValue - at * callCost) at = i + 1;
    });
    return at;
  }, [d, saleValue, callCost]);

  const points = useMemo(
    () =>
      Array.from({ length: POINTS + 1 }, (_, i) => {
        const n = Math.round((leads * i) / POINTS);
        const model = n && d ? d.sales[n - 1] : 0;
        const random = n * baseRate;
        return { n, model, random, modelProfit: model * saleValue - n * callCost, randomProfit: random * saleValue - n * callCost };
      }),
    [d, leads, baseRate, saleValue, callCost],
  );

  const sales = salesAt(calls);
  const random = calls * baseRate;
  const extra = Math.round(sales - random);
  const ready = d !== undefined;

  if (planner.error && !d)
    return (
      <Page>
        <PageTitle>{t('nav.planner')}</PageTitle>
        <Card>
          <QueryError error={planner.error} onRetry={() => planner.refetch()} />
        </Card>
      </Page>
    );
  if (ready && leads === 0)
    return (
      <Page>
        <PageTitle>{t('nav.planner')}</PageTitle>
        <Card>
          <p className="py-10 text-center text-xs text-ink-40">{t('planner.empty')}</p>
        </Card>
      </Page>
    );

  return (
    <Page>
      <PageTitle>{t('nav.planner')}</PageTitle>

      <Card title={t('planner.question')} right={<span className="text-xs text-ink-40">{t('planner.exampleValues')}</span>}>
        <div className="grid items-end gap-5 lg:grid-cols-[minmax(0,1fr)_130px_130px_auto]">
          <label className="flex min-w-0 flex-col gap-2 text-xs text-ink-40">
            <span className="flex items-baseline justify-between gap-2">
              {t('planner.calls')}
              <span className="text-sm font-semibold tabular-nums text-ink">{t('planner.ofLeads', { n: fmtNum(calls), total: fmtNum(leads) })}</span>
            </span>
            <input
              type="range"
              className="h-8 w-full cursor-pointer"
              style={{ accentColor: SERIES[0] }}
              min={1}
              max={Math.max(1, leads)}
              value={calls}
              disabled={!ready}
              onChange={(e) => setCalls(Number(e.target.value))}
            />
          </label>
          <MoneyInput label={t('planner.saleValue')} value={saleValue} onChange={setSaleValue} />
          <MoneyInput label={t('planner.callCost')} value={callCost} onChange={setCallCost} />
          <button type="button" className="btn-primary" disabled={!ready || best === 0} onClick={() => setCalls(best)}>
            {t('planner.useBest')}
          </button>
        </div>
        {ready && <p className="text-xs text-ink-80">{best > 0 ? t('planner.bestText', { n: fmtNum(best), profit: fmtNum(profit(salesAt(best), best), 0) }) : t('planner.noProfit')}</p>}
      </Card>

      <KpiRow>
        <KpiCard label={t('planner.sales')} value={ready ? fmtNum(sales) : undefined} hint={t('planner.shareOfAll', { pct: fmtPct(d?.totalSales ? sales / d.totalSales : 0) })} variant="blue" />
        <KpiCard label={t('planner.conversion')} value={ready ? fmtPct(calls ? sales / calls : 0, 1) : undefined} hint={t('planner.randomRate', { pct: fmtPct(baseRate, 1) })} variant="indigo" />
        <KpiCard label={t('planner.extra')} value={ready ? `${extra > 0 ? '+' : ''}${fmtNum(extra)}` : undefined} hint={t('planner.vsRandom')} variant="blue" />
        <KpiCard label={t('planner.profit')} value={ready ? fmtNum(profit(sales, calls), 0) : undefined} hint={t('planner.randomProfit', { value: fmtNum(profit(random, calls), 0) })} variant="indigo" />
      </KpiRow>

      <div className="grid gap-gap lg:grid-cols-2">
        <PlanChart title={t('planner.salesChart')} rows={points} model="model" random="random" calls={calls} ready={ready} />
        <PlanChart title={t('planner.profitChart')} rows={points} model="modelProfit" random="randomProfit" calls={calls} ready={ready} />
      </div>

      <p className="text-xs text-ink-40">{t('planner.method', { total: fmtNum(leads) })}</p>
    </Page>
  );
}

function MoneyInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-2 text-xs text-ink-40">
      {label}
      <input type="number" min={0} step={1} className="input w-full" value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} />
    </label>
  );
}

type Row = Record<'n' | 'model' | 'random' | 'modelProfit' | 'randomProfit', number>;

function PlanChart({ title, rows, model, random, calls, ready }: { title: string; rows: Row[]; model: keyof Row; random: keyof Row; calls: number; ready: boolean }) {
  const { t } = useTranslation();
  return (
    <Card
      title={title}
      right={
        <span className="flex items-center gap-3">
          <LegendItem color={SERIES[0]} label={t('planner.byModel')} shape="line" />
          <LegendItem color={SERIES[1]} label={t('planner.byChance')} shape="line" dashed />
        </span>
      }
    >
      {!ready ? (
        <BlockSkeleton height={260} />
      ) : (
        <div className="h-[260px] w-full" role="img" aria-label={title}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="n" type="number" domain={[0, 'dataMax']} tick={AXIS} axisLine={false} tickLine={false} tickFormatter={(v: number) => fmtNum(v)} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} width={52} tickFormatter={(v: number) => fmtNum(v)} />
              <Tooltip {...tooltipProps} cursor={{ stroke: GRID }} labelFormatter={(n: number) => t('planner.callsCount', { value: fmtNum(n) })} formatter={(v: number) => fmtNum(v, 0)} />
              <ReferenceLine x={calls} stroke="rgb(var(--text))" strokeOpacity={0.5} />
              <Line dataKey={model} name={t('planner.byModel')} stroke={SERIES[0]} strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line dataKey={random} name={t('planner.byChance')} stroke={SERIES[1]} strokeWidth={2} strokeDasharray="5 5" dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
