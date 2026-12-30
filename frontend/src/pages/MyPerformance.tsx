import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, queryKeys } from '../api/client';
import type { CallOutcome } from '../api/types';
import { useUser } from '../auth/AuthContext';
import SimpleBarChart from '../components/SimpleBarChart';
import {
  BlockSkeleton,
  Card,
  EmptyRow,
  KpiCard,
  KpiRow,
  Page,
  QueryError,
  Segmented,
  StatusLabel,
  Table,
  TableFooter,
  TableSkeleton,
  cellClass,
  fmtDateTime,
  fmtNum,
  fmtPct,
  numCell,
  rowClass,
  usePagination,
} from '../components/ui';

type Period = 'today' | 'week';

const OUTCOME_TONE: Record<CallOutcome, 'success' | 'neutral' | 'warning'> = {
  subscribed: 'success',
  not_interested: 'neutral',
  no_answer: 'neutral',
  call_back: 'warning',
};

/** The signed-in agent's calls from ops.call_log: KPI row and two cards (channels | history) on one screen. */
export default function MyPerformance() {
  const { t } = useTranslation();
  const user = useUser();
  const [period, setPeriod] = useState<Period>('today');
  const summary = useQuery({ queryKey: queryKeys.mySummary(period), queryFn: () => api.getMySummary(period), placeholderData: (prev) => prev });

  const s = summary.data;
  const paging = usePagination(s?.history ?? [], 25);
  const vsLabel = period === 'today' ? t('me.vsYesterday') : t('me.vsLastWeek');

  return (
    <Page fill>
      <div className="flex shrink-0 items-center justify-between">
        <h1 className="text-sm font-semibold">{t('me.title', { name: s?.name ?? user.name })}</h1>
        <Segmented<Period>
          value={period}
          onChange={setPeriod}
          options={[
            { value: 'today', label: t('periods.today') },
            { value: 'week', label: t('periods.week') },
          ]}
        />
      </div>

      {summary.error && !s ? (
        <Card>
          <QueryError error={summary.error} onRetry={() => summary.refetch()} />
        </Card>
      ) : (
        <>
          <KpiRow>
            <KpiCard label={t('me.calls')} value={s && fmtNum(s.calls)} trend={s?.trend?.calls} hint={s && t('me.teamAvg', { value: fmtNum(s.teamAverage.calls, 1) })} variant="blue" />
            <KpiCard label={t('me.sales')} value={s && fmtNum(s.sales)} trend={s?.trend?.sales} hint={s && t('me.teamAvg', { value: fmtNum(s.teamAverage.sales, 1) })} variant="indigo" />
            <KpiCard
              label={t('me.conversion')}
              value={s && fmtPct(s.conversionRate, 1)}
              trend={s?.trend?.conversionRate}
              hint={s && t('me.teamAvg', { value: fmtPct(s.teamAverage.conversionRate, 1) })}
              variant="blue"
            />
          </KpiRow>
          {s && (
            <p className="-mt-3 text-xs text-ink-40">
              {s.trend ? vsLabel : t('me.noComparison')} · {t('me.teamAvgHint')}
            </p>
          )}

          <div className="grid min-h-0 flex-1 gap-gap lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <Card title={t('me.byChannel')} right={<span className="text-xs text-ink-40">{period === 'today' ? t('periods.today') : t('periods.week')}</span>} className="min-h-0">
              {!s ? (
                <BlockSkeleton height={220} />
              ) : s.calls === 0 ? (
                <p className="py-10 text-center text-xs text-ink-40">{t('app.noCallsYet')}</p>
              ) : (
                <>
                  <SimpleBarChart
                    data={s.byChannel.map((c) => ({
                      key: c.channel,
                      label: t(`common.${c.channel}`),
                      value: c.conversionRate,
                      detail: t('me.callsCount', { count: c.calls }),
                    }))}
                    valueLabel={t('me.conversion')}
                    format={(v) => fmtPct(v)}
                    colorful
                  />
                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    {s.byChannel.map((c) => (
                      <div key={c.channel}>
                        <dt className="text-ink-40">{t(`common.${c.channel}`)}</dt>
                        <dd className="tabular-nums">
                          {fmtPct(c.conversionRate, 1)} · {t('me.callsCount', { count: c.calls })}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </Card>

            <Card title={t('me.history')} right={s && <span className="text-xs text-ink-40">{t('me.historyCount', { count: s.history.length })}</span>} fill className="lg:h-full">
              {!s ? (
                <TableSkeleton rows={8} cols={4} />
              ) : (
                <Table head={[t('columns.time'), { label: t('columns.lead'), num: true }, t('columns.channelUsed'), t('columns.outcome')]} scroll>
                  {paging.pageItems.map((h) => (
                    <tr key={h.callId} className={rowClass()}>
                      <td className={`${cellClass} tabular-nums`}>{fmtDateTime(h.callTime)}</td>
                      <td className={numCell}>#{h.leadId}</td>
                      <td className={cellClass}>{t(`common.${h.channel}`)}</td>
                      <td className={cellClass}>
                        <StatusLabel tone={OUTCOME_TONE[h.outcome]}>{t(`card.outcomes.${h.outcome}`)}</StatusLabel>
                      </td>
                    </tr>
                  ))}
                  {s.history.length === 0 && <EmptyRow colSpan={4}>{t('app.noCallsYet')}</EmptyRow>}
                </Table>
              )}
              <TableFooter {...paging} />
            </Card>
          </div>
        </>
      )}
    </Page>
  );
}
