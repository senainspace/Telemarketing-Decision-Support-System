import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Unlock, UserPlus } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, queryKeys } from '../api/client';
import type { LeadListQuery } from '../api/types';
import LeadFilters, { LeadStatusText, pctToScore, type FilterValues } from '../components/LeadFilters';
import { AXIS, GRID, PALETTE, tooltipProps } from '../components/SimpleBarChart';
import {
  BlockSkeleton,
  Card,
  CheckCell,
  EmptyRow,
  ICON,
  KpiCard,
  KpiRow,
  LegendItem,
  MenuCell,
  Page,
  Popover,
  RowMenu,
  ScoreCell,
  Table,
  TableFooter,
  TableSkeleton,
  cellClass,
  fmtDateTime,
  fmtName,
  fmtNum,
  numCell,
  rowClass,
  usePagination,
  useSelection,
  QueryError,
} from '../components/ui';
import { useLayout } from '../layout/RightPanelContext';
import { toast } from '../toast';

/** Manager / admin view (eCommerce layout): 2×2 KPIs and calls by agent, then the lead table. */
export default function QueueMonitor() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { lead, showLead } = useLayout();
  const [filters, setFilters] = useState<FilterValues>({});
  const [sort, setSort] = useState<LeadListQuery['sort']>('score_desc');
  const deferred = useDeferredValue(filters);

  const stats = useQuery({ queryKey: queryKeys.queueStats, queryFn: api.getQueueStats, refetchInterval: 15_000 });
  const agents = useQuery({ queryKey: queryKeys.agents, queryFn: api.getAgents, staleTime: 5 * 60_000 });

  const query: LeadListQuery = {
    tab: 'all',
    status: deferred.status,
    agentId: deferred.agentId,
    channel: deferred.channel,
    ageGroup: deferred.ageGroup,
    minScore: pctToScore(deferred.minPct),
    maxScore: pctToScore(deferred.maxPct),
    search: deferred.search?.trim() || undefined,
    sort,
  };
  const list = useQuery({ queryKey: queryKeys.leadList(query), queryFn: () => api.listLeads(query), placeholderData: (prev) => prev, refetchInterval: 15_000 });
  const items = list.data?.items ?? [];
  const paging = usePagination(items, 25);
  const selection = useSelection(paging.pageItems.map((l) => l.leadId));

  const assign = useMutation({
    mutationFn: async ({ ids, agentId }: { ids: number[]; agentId: number | null }) => {
      // one lead that cannot be assigned (e.g. already called) does not stop the others
      const results = await Promise.allSettled(ids.map((id) => api.assignLead(id, agentId)));
      const done = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
      if (done === 0 && failed) throw failed.reason;
      return { done, total: ids.length };
    },
    onSuccess: ({ done, total }, { ids, agentId }) => {
      const name = agents.data?.find((a) => a.id === agentId)?.name ?? '';
      const what = agentId === null ? t('monitor.unlocked') : t('monitor.assigned', { name });
      toast.success(total === 1 ? `#${ids[0]} · ${what}` : done < total ? t('monitor.bulkPartly', { count: done, total, what }) : t('monitor.bulkDone', { count: done, what }));
      selection.clear();
      qc.invalidateQueries({ queryKey: ['calls'] });
    },
  });

  const s = stats.data;
  const selectedIds = [...selection.selected];

  return (
    <Page fill>
      <div className="grid shrink-0 gap-gap lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <KpiRow cols={2}>
          <KpiCard label={t('monitor.waiting')} value={s && fmtNum(s.waiting)} hint={s && t('monitor.skippedHint', { n: fmtNum(s.skipped) })} variant="blue" />
          <KpiCard label={t('monitor.inProgress')} value={s && fmtNum(s.inProgress)} variant="indigo" />
          <KpiCard label={t('monitor.calledToday')} value={s && fmtNum(s.calledToday)} variant="indigo" />
          <KpiCard label={t('monitor.callbacksDue')} value={s && fmtNum(s.callbacksDue)} hint={s && t('monitor.scheduledCallbacks', { n: s.callbacksScheduled })} variant="blue" />
        </KpiRow>

        <Card
          title={t('monitor.chartTitle')}
          right={
            <span className="flex items-center gap-3">
              <LegendItem color={PALETTE[0]} label={t('columns.sales')} />
              <LegendItem color="rgb(var(--chart-blue) / 0.35)" label={t('monitor.otherCalls')} />
            </span>
          }
        >
          {stats.isLoading ? <BlockSkeleton height={140} /> : <CallsByAgent agents={s?.agents ?? []} />}
        </Card>
      </div>
      {stats.error && <QueryError error={stats.error} onRetry={() => stats.refetch()} />}

      <Card fill title={t('monitor.tableTitle')}>
        <LeadFilters
          value={filters}
          onChange={setFilters}
          agents={agents.data}
          showStatus
          sort={sort}
          onSort={(s) => setSort(s as LeadListQuery['sort'])}
          actions={
            selection.count > 0 && (
              <>
                <span className="text-xs tabular-nums">{t('table.selected', { count: selection.count })}</span>
                <Popover
                  label={t('monitor.assignTo')}
                  align="start"
                  className="btn-ghost h-7 px-2 text-xs"
                  trigger={
                    <>
                      <UserPlus size={14} strokeWidth={ICON.stroke} /> {t('monitor.assignTo')}
                    </>
                  }
                >
                  {(close) =>
                    (agents.data ?? []).map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        role="menuitem"
                        className="menu-item"
                        onClick={() => {
                          close();
                          assign.mutate({ ids: selectedIds, agentId: a.id });
                        }}
                      >
                        {a.name}
                      </button>
                    ))
                  }
                </Popover>
                <button type="button" className="btn-ghost h-7 px-2 text-xs" onClick={() => assign.mutate({ ids: selectedIds, agentId: null })} disabled={assign.isPending}>
                  <Unlock size={14} strokeWidth={ICON.stroke} /> {t('monitor.unlock')}
                </button>
              </>
            )
          }
        />
        {list.isLoading ? (
          <TableSkeleton rows={8} cols={8} />
        ) : list.error ? (
          <QueryError error={list.error} onRetry={() => list.refetch()} />
        ) : (
          <Table
            scroll
            selection={selection.header}
            head={[
              t('columns.lead'),
              t('columns.job'),
              { label: t('columns.score'), num: true },
              t('columns.status'),
              t('columns.assigned'),
              { label: t('columns.attempts'), num: true },
              t('columns.lastCall'),
              '',
            ]}
          >
            {paging.pageItems.map((l) => {
              const locked = l.status === 'in_progress' || l.status === 'callback';
              return (
                <tr key={l.leadId} onClick={() => showLead(l.leadId)} className={rowClass({ selected: lead === l.leadId || selection.has(l.leadId), clickable: true })}>
                  <CheckCell checked={selection.has(l.leadId)} onChange={() => selection.toggle(l.leadId)} />
                  <td className={cellClass}>#{l.leadId}</td>
                  <td className={cellClass}>
                    {fmtName(l.job)} <span className="text-ink-40">· {l.age}</span>
                  </td>
                  <td className={cellClass}>
                    <ScoreCell score={l.score} threshold={list.data?.threshold} />
                  </td>
                  <td className={cellClass}>
                    <LeadStatusText status={l.status} />
                  </td>
                  <td className={cellClass}>{l.assignedAgentName ?? <span className="text-ink-20">–</span>}</td>
                  <td className={numCell}>{l.attemptCount ?? 0}</td>
                  <td className={`${cellClass} tabular-nums`}>
                    {l.lastCallAt ? (
                      <>
                        {fmtDateTime(l.lastCallAt)} <span className="text-ink-40">· {l.lastAgentName}</span>
                      </>
                    ) : (
                      <span className="text-ink-20">–</span>
                    )}
                  </td>
                  <MenuCell>
                    <RowMenu
                      items={[
                        { label: t('table.openCard'), icon: Eye, onClick: () => showLead(l.leadId) },
                        ...(l.status !== 'called'
                          ? (agents.data ?? []).map((a) => ({
                              label: t('monitor.assignToName', { name: a.name }),
                              icon: UserPlus,
                              onClick: () => assign.mutate({ ids: [l.leadId], agentId: a.id }),
                            }))
                          : []),
                        ...(locked ? [{ label: t('monitor.unlock'), icon: Unlock, onClick: () => assign.mutate({ ids: [l.leadId], agentId: null }) }] : []),
                      ]}
                    />
                  </MenuCell>
                </tr>
              );
            })}
            {items.length === 0 && <EmptyRow colSpan={9}>{t('queue.noLeads')}</EmptyRow>}
          </Table>
        )}
        <TableFooter {...paging}>{(list.data?.total ?? 0) > items.length ? ` · ${t('table.loadedOf', { total: fmtNum(list.data?.total ?? 0) })}` : ''}</TableFooter>
      </Card>
    </Page>
  );
}

/** Today's calls per agent as stacked rounded bars: sales (solid) and other calls (light), like "Projections vs Actuals". */
function CallsByAgent({ agents }: { agents: { agentId: number; name: string; calls: number; sales: number }[] }) {
  const { t } = useTranslation();
  const data = agents.map((a) => ({ name: a.name.split(' ')[0], sales: a.sales, other: Math.max(a.calls - a.sales, 0) }));
  if (data.length === 0) return <p className="py-10 text-center text-xs text-ink-40">{t('team.empty')}</p>;
  return (
    <div className="h-[140px] w-full" role="img" aria-label={t('monitor.chartTitle')}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 4, left: -16, bottom: 0 }} barCategoryGap="40%">
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} width={40} />
          <Tooltip {...tooltipProps} />
          <Bar dataKey="sales" name={t('columns.sales')} stackId="a" maxBarSize={28} isAnimationActive={false}>
            {data.map((_, i) => (
              <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
            ))}
          </Bar>
          <Bar dataKey="other" name={t('monitor.otherCalls')} stackId="a" radius={[8, 8, 0, 0]} maxBarSize={28} isAnimationActive={false}>
            {data.map((_, i) => (
              <Cell key={i} fill={PALETTE[i % PALETTE.length]} fillOpacity={0.35} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
