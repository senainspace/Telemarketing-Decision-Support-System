import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, queryKeys } from '../api/client';
import SimpleBarChart from '../components/SimpleBarChart';
import { Card, EmptyRow, KpiCard, KpiRow, QueryError, ScoreCell, Segmented, Table, TableSkeleton, Toolbar, cellClass, fmtNum, fmtPct, numCell, rowClass } from '../components/ui';

type Preset = 'today' | 'week' | 'last30' | 'custom';

const toDateInput = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

function presetRange(p: Exclude<Preset, 'custom'>): [string, string] {
  const today = new Date();
  const start = new Date(today);
  if (p === 'week') start.setDate(today.getDate() - ((today.getDay() + 6) % 7)); // Monday
  if (p === 'last30') start.setDate(today.getDate() - 29);
  return [toDateInput(start), toDateInput(today)];
}

export default function TeamPerformance() {
  const { t } = useTranslation();
  const [preset, setPreset] = useState<Preset>('week');
  const [[from, to], setRange] = useState<[string, string]>(() => presetRange('week'));
  const team = useQuery({ queryKey: queryKeys.team(from, to), queryFn: () => api.getTeam(from, to), placeholderData: (prev) => prev });

  const choose = (p: Preset) => {
    setPreset(p);
    if (p !== 'custom') setRange(presetRange(p));
  };

  const members = [...(team.data?.members ?? [])].sort((a, b) => b.calls - a.calls || a.name.localeCompare(b.name));
  const anyCalls = members.some((m) => m.calls > 0);
  const total = team.data?.total;
  const dateInput = 'select';

  return (
    <div className="flex flex-col gap-section">
      <Toolbar onPage>
        <Segmented<Preset>
          value={preset}
          onChange={choose}
          options={[
            { value: 'today', label: t('periods.today') },
            { value: 'week', label: t('periods.week') },
            { value: 'last30', label: t('periods.last30') },
            { value: 'custom', label: t('periods.custom') },
          ]}
        />
        <label className="ml-auto flex items-center gap-2 text-xs text-ink-40">
          {t('filters.from')}
          <input
            type="date"
            className={dateInput}
            value={from}
            max={to}
            onChange={(e) => {
              setPreset('custom');
              setRange([e.target.value, to]);
            }}
          />
        </label>
        <label className="flex items-center gap-2 text-xs text-ink-40">
          {t('filters.to')}
          <input
            type="date"
            className={dateInput}
            value={to}
            min={from}
            max={toDateInput(new Date())}
            onChange={(e) => {
              setPreset('custom');
              setRange([from, e.target.value]);
            }}
          />
        </label>
      </Toolbar>

      {team.error && !team.data && (
        <Card>
          <QueryError error={team.error} onRetry={() => team.refetch()} />
        </Card>
      )}

      <KpiRow>
        <KpiCard label={t('team.calls')} value={total ? fmtNum(total.calls) : undefined} variant="blue" />
        <KpiCard label={t('team.sales')} value={total ? fmtNum(total.sales) : undefined} variant="indigo" />
        <KpiCard label={t('team.conversion')} value={total ? fmtPct(total.conversionRate, 1) : undefined} variant="blue" />
        <KpiCard label={t('team.callbacks')} value={total ? fmtNum(total.callbacks) : undefined} hint={total && t('team.noAnswerRate', { value: fmtPct(total.noAnswerRate, 1) })} variant="indigo" />
      </KpiRow>

      <div className="grid gap-gap lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card title={t('team.tableTitle')}>
          {team.isLoading ? (
            <TableSkeleton rows={4} cols={7} />
          ) : (
            <Table
              head={[
                t('columns.agent'),
                { label: t('columns.calls'), num: true },
                { label: t('columns.sales'), num: true },
                { label: t('columns.conversion'), num: true },
                { label: t('columns.callbacks'), num: true },
                { label: t('columns.noAnswerRate'), num: true },
                { label: t('columns.avgScore'), num: true },
              ]}
            >
              {members.map((m) => (
                <tr key={m.agentId} className={rowClass()}>
                  <td className={cellClass}>{m.name}</td>
                  <td className={numCell}>{fmtNum(m.calls)}</td>
                  <td className={numCell}>{fmtNum(m.sales)}</td>
                  <td className={numCell}>{m.calls ? fmtPct(m.conversionRate, 1) : '–'}</td>
                  <td className={numCell}>{fmtNum(m.callbacks)}</td>
                  <td className={numCell}>{m.calls ? fmtPct(m.noAnswerRate, 1) : '–'}</td>
                  <td className={cellClass}>{m.avgScore === null ? <span className="block text-right text-ink-20">–</span> : <ScoreCell score={m.avgScore} />}</td>
                </tr>
              ))}
              {members.length === 0 && <EmptyRow colSpan={7}>{t('team.empty')}</EmptyRow>}
            </Table>
          )}
        </Card>

        <Card title={t('team.chartTitle')}>
          {!anyCalls ? (
            <p className="py-10 text-center text-xs text-ink-40">{t('app.noCallsYet')}</p>
          ) : (
          <SimpleBarChart
            colorful
            data={members.filter((m) => m.calls > 0).map((m) => ({ key: String(m.agentId), label: m.name.split(' ')[0], value: m.conversionRate, detail: t('me.callsCount', { count: m.calls }) }))}
            valueLabel={t('team.conversion')}
            format={(v) => fmtPct(v)}
          />
          )}
        </Card>
      </div>
    </div>
  );
}
