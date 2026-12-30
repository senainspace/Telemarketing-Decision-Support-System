import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Eye, Inbox } from 'lucide-react';
import { useDeferredValue, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, queryKeys } from '../api/client';
import type { LeadDetail, LeadListItem, LeadListQuery } from '../api/types';
import { LeadCard, isTyping } from '../components/CustomerCard';
import LeadFilters, { pctToScore, type FilterValues } from '../components/LeadFilters';
import {
  Card,
  CheckCell,
  EmptyRow,
  ICON,
  KpiCard,
  KpiRow,
  MenuCell,
  Page,
  QueryError,
  RowMenu,
  ScoreCell,
  Skeleton,
  StatusLabel,
  Table,
  TableFooter,
  TableSkeleton,
  TextTabs,
  cellClass,
  fmtDateTime,
  fmtName,
  fmtPct,
  numCell,
  rowClass,
  usePagination,
  useSelection,
  type Column,
} from '../components/ui';
import { useLayout } from '../layout/RightPanelContext';

type AgentTab = 'to_call' | 'called_today' | 'skipped';

/** Agent's call queue: daily summary, the "Next lead" workspace and read-only lead lists. */
export default function CallQueue() {
  return (
    <Page>
      <AgentSummaryStrip />
      <Workspace />
      <LeadLists />
    </Page>
  );
}

function AgentSummaryStrip() {
  const { t } = useTranslation();
  const { data, error, refetch } = useQuery({ queryKey: queryKeys.mySummary('today'), queryFn: () => api.getMySummary('today') });

  return (
    <>
      <KpiRow>
        {/* trend vs. yesterday at the same time; hidden when there is nothing to compare with */}
        <KpiCard label={t('queue.todayCalls')} value={data?.calls} trend={data?.trend?.calls} variant="blue" />
        <KpiCard label={t('queue.todaySales')} value={data?.sales} trend={data?.trend?.sales} variant="indigo" />
        <KpiCard label={t('queue.todayConversion')} value={data ? fmtPct(data.conversionRate, 1) : undefined} trend={data?.trend?.conversionRate} variant="blue" />
      </KpiRow>
      {error && (
        <Card>
          <QueryError error={error} onRetry={() => refetch()} />
        </Card>
      )}
    </>
  );
}

/** The lead the agent is working on, or the "Next lead" button (shortcut N). */
function Workspace() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [lead, setLead] = useState<LeadDetail | null>(null);
  const [empty, setEmpty] = useState(false);

  // after a page reload the locked lead comes back
  const current = useQuery({
    queryKey: queryKeys.currentLead,
    queryFn: api.currentLead,
    staleTime: 0,
  });
  useEffect(() => {
    if (current.data) setLead(current.data);
  }, [current.data]);

  const refreshLists = () =>
    qc.invalidateQueries({ queryKey: ["calls", "list"] });

  const next = useMutation({
    mutationFn: api.nextLead,
    onSuccess: (l) => {
      setLead(l);
      setEmpty(!l);
      qc.setQueryData(queryKeys.currentLead, l);
      refreshLists();
    },
    // the outcome of the open lead is saved already, so it must not stay on screen
    onError: () => setLead(null),
  });

  const release = useMutation({
    mutationFn: (leadId: number) => api.releaseLead(leadId),
    onSuccess: () => {
      setLead(null);
      setEmpty(false);
      qc.setQueryData(queryKeys.currentLead, null);
      refreshLists();
    },
  });

  // N = Next lead (only when no lead is open, so a lead is never left half-done)
  const startNext = next.mutate;
  const busy = next.isPending;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
      if ((e.key === "n" || e.key === "N") && !lead && !busy) {
        e.preventDefault();
        startNext();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lead, busy, startNext]);

  if (current.isLoading)
    return (
      <Card>
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </Card>
    );

  if (lead)
    return (
      <Card className={`transition-opacity ${busy ? "opacity-60" : ""}`}>
        <LeadCard
          lead={lead}
          wide
          onSaved={() => next.mutate()} // the next lead comes automatically
          onSkip={() => release.mutate(lead.leadId)}
          skipping={release.isPending}
        />
      </Card>
    );

  return (
    <Card>
      <div className="flex flex-col items-center gap-2.5 py-6 text-center">
        {empty ? (
          <>
            <Inbox
              size={24}
              strokeWidth={ICON.stroke}
              className="text-ink-40"
            />
            <p className="text-sm font-semibold">{t("queue.empty")}</p>
            <p className="max-w-md text-xs text-ink-40">
              {t("queue.emptyHint")}
            </p>
          </>
        ) : (
          <p className="max-w-md text-xs text-ink-40">{t("queue.nextHint")}</p>
        )}
        <button
          type="button"
          className="btn-primary h-10 px-6 text-sm"
          onClick={() => next.mutate()}
          disabled={busy}
        >
          {busy ? t("queue.loadingNext") : t("queue.nextLead")}
          <ArrowRight size={ICON.sm} strokeWidth={ICON.stroke} />
          <kbd className="kbd ml-1">N</kbd>
        </button>
        {current.error && <QueryError error={current.error} onRetry={() => current.refetch()} />}
      </div>
    </Card>
  );
}

/** Read-only lists; a row opens the customer card in the right panel. */
function LeadLists() {
  const { t } = useTranslation();
  const { lead, showLead } = useLayout();
  const [tab, setTab] = useState<AgentTab>('to_call');
  const [filters, setFilters] = useState<FilterValues>({});
  const [sort, setSort] = useState<LeadListQuery['sort']>();
  const deferred = useDeferredValue(filters);

  const query: LeadListQuery = {
    tab,
    channel: deferred.channel,
    ageGroup: deferred.ageGroup,
    minScore: pctToScore(deferred.minPct),
    maxScore: pctToScore(deferred.maxPct),
    search: deferred.search?.trim() || undefined,
    sort,
  };
  const list = useQuery({ queryKey: queryKeys.leadList(query), queryFn: () => api.listLeads(query), placeholderData: (prev) => prev });
  const items = list.data?.items ?? [];
  const paging = usePagination(items, 10);
  const selection = useSelection(paging.pageItems.map((l) => l.leadId));

  const base: Column[] = [t('columns.lead'), { label: t('columns.age'), num: true }, t('columns.job'), { label: t('columns.score'), num: true }];
  const head: Column[] = [
    ...base,
    ...(tab === 'to_call'
      ? [t('columns.channel'), { label: t('columns.attempts'), num: true }, t('columns.nextTry')]
      : tab === 'called_today'
        ? [t('columns.lastOutcome'), t('columns.lastCall'), t('columns.status')]
        : [t('columns.channel'), t('columns.reason')]),
    '',
  ];

  return (
    <Card
      title={
        <TextTabs<AgentTab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'to_call', label: t('queue.tabs.to_call') },
            { value: 'called_today', label: t('queue.tabs.called_today') },
            { value: 'skipped', label: t('queue.tabs.skipped') },
          ]}
        />
      }
      right={<span className="text-xs text-ink-40">{t('queue.listHint')}</span>}
    >
      <LeadFilters
        value={filters}
        onChange={setFilters}
        sort={sort ?? (tab === 'called_today' ? 'last_call' : 'score_desc')}
        onSort={(s) => setSort(s as LeadListQuery['sort'])}
        actions={
          selection.count > 0 && (
            <>
              <span className="text-xs tabular-nums">{t('table.selected', { count: selection.count })}</span>
              <button type="button" className="btn-ghost h-7 px-2 text-xs" onClick={selection.clear}>
                {t('table.clear')}
              </button>
            </>
          )
        }
      />
      {list.isLoading ? (
        <TableSkeleton cols={head.length} />
      ) : list.error ? (
        <QueryError error={list.error} onRetry={() => list.refetch()} />
      ) : (
        <Table head={head} selection={selection.header}>
          {paging.pageItems.map((l) => (
            <tr key={l.leadId} onClick={() => showLead(l.leadId)} className={rowClass({ selected: lead === l.leadId || selection.has(l.leadId), clickable: true })}>
              <CheckCell checked={selection.has(l.leadId)} onChange={() => selection.toggle(l.leadId)} />
              <td className={cellClass}>
                #{l.leadId}
                {l.previousOutcome === 'success' && <span className="badge ml-2 bg-accent-indigo font-regular">{t('queue.previousSuccess')}</span>}
              </td>
              <td className={numCell}>{l.age}</td>
              <td className={cellClass}>{fmtName(l.job)}</td>
              <td className={cellClass}>
                <ScoreCell score={l.score} threshold={list.data?.threshold} />
              </td>
              {tab === 'to_call' && (
                <>
                  <td className={cellClass}>{t(`common.${l.recommendedChannel}`)}</td>
                  <td className={numCell}>{l.attemptCount ?? 0}</td>
                  <td className={cellClass}>{l.nextActionAt && new Date(l.nextActionAt) > new Date() ? t('status.retryAt', { time: fmtDateTime(l.nextActionAt) }) : '–'}</td>
                </>
              )}
              {tab === 'called_today' && (
                <>
                  <td className={cellClass}>{l.lastOutcome ? t(`card.outcomes.${l.lastOutcome}`) : '–'}</td>
                  <td className={`${cellClass} tabular-nums`}>{l.lastCallAt ? fmtDateTime(l.lastCallAt) : '–'}</td>
                  <td className={cellClass}>
                    <StatusLabel tone={l.status === 'called' ? 'success' : 'warning'}>{t(`status.${l.status === 'in_progress' ? 'inProgress' : l.status}`)}</StatusLabel>
                  </td>
                </>
              )}
              {tab === 'skipped' && (
                <>
                  <td className={cellClass}>{t(`common.${l.recommendedChannel}`)}</td>
                  <td className={`${cellClass} text-ink-40`}>{SkipReason(l, list.data?.stopRuleCalls ?? 4, t)}</td>
                </>
              )}
              <MenuCell>
                <RowMenu items={[{ label: t('table.openCard'), icon: Eye, onClick: () => showLead(l.leadId) }]} />
              </MenuCell>
            </tr>
          ))}
          {items.length === 0 && <EmptyRow colSpan={head.length + 1}>{t('queue.noLeads')}</EmptyRow>}
        </Table>
      )}
      <TableFooter {...paging} />
    </Card>
  );
}

function SkipReason(l: LeadListItem, stopRule: number, t: (k: string, o?: Record<string, unknown>) => string) {
  const calls = l.campaignContacts + (l.attemptCount ?? 0);
  if (calls >= stopRule) return t('queue.reason.stopRule', { n: calls });
  if ((l.attemptCount ?? 0) >= 3) return t('queue.reason.attempts', { n: l.attemptCount });
  return t('queue.reason.threshold');
}
