import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, PhoneOutgoing } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { api, queryKeys } from '../api/client';
import type { LeadListQuery } from '../api/types';
import LeadFilters, { LEAD_SORTS, pctToScore, sortLeads, type FilterValues, type LeadSort } from '../components/LeadFilters';
import {
  Card,
  CheckCell,
  EmptyRow,
  ICON,
  KpiCard,
  KpiRow,
  MenuCell,
  Page,
  RowMenu,
  ScoreCell,
  StatusLabel,
  Table,
  TableFooter,
  TableSkeleton,
  cellClass,
  fmtDateTime,
  fmtName,
  numCell,
  rowClass,
  usePagination,
  useSelection,
  QueryError,
} from '../components/ui';
import { useLayout } from '../layout/RightPanelContext';

const QUERY: LeadListQuery = { tab: 'callbacks' };

/** The agent's callbacks. "Call now" locks the lead and opens it in the Call Queue workspace. */
export default function Callbacks() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { lead, showLead } = useLayout();
  const [filters, setFilters] = useState<FilterValues>({});
  const [sort, setSort] = useState<LeadSort>('due');
  const list = useQuery({ queryKey: queryKeys.leadList(QUERY), queryFn: () => api.listLeads(QUERY), refetchInterval: 60_000 });

  const claim = useMutation({
    mutationFn: (leadId: number) => api.claimLead(leadId),
    onSuccess: (l) => {
      qc.setQueryData(queryKeys.currentLead, l);
      qc.invalidateQueries({ queryKey: ['calls'] });
      navigate('/queue');
    },
  });

  const all = list.data?.items ?? [];
  const now = new Date();
  const isDue = (iso?: string | null) => !!iso && new Date(iso) <= now;
  const due = all.filter((c) => isDue(c.nextActionAt)).length;

  // filters run on the loaded callbacks; due ones first unless another order is chosen
  const items = useMemo(() => {
    const q = filters.search?.trim().toLowerCase();
    const min = pctToScore(filters.minPct) ?? 0;
    const max = pctToScore(filters.maxPct) ?? 1;
    const rows = all.filter(
      (c) =>
        (!q || String(c.leadId).includes(q) || c.job.toLowerCase().includes(q)) &&
        (!filters.channel || c.recommendedChannel === filters.channel) &&
        (!filters.ageGroup || c.ageGroup === filters.ageGroup) &&
        c.score >= min &&
        c.score <= max,
    );
    return sortLeads(rows, sort);
  }, [all, filters, sort]);
  const paging = usePagination(items, 15);
  const selection = useSelection(paging.pageItems.map((c) => c.leadId));

  return (
    <Page>
      <KpiRow>
        <KpiCard label={t('callbacks.open')} value={list.data ? all.length : undefined} variant="blue" />
        <KpiCard label={t('callbacks.overdue')} value={list.data ? due : undefined} variant="indigo" />
        <KpiCard label={t('callbacks.scheduled')} value={list.data ? all.length - due : undefined} variant="blue" />
      </KpiRow>

      <Card title={t('callbacks.title')} right={<span className="text-xs text-ink-40">{t('callbacks.hint')}</span>}>
        <LeadFilters
          value={filters}
          onChange={setFilters}
          sort={sort}
          sorts={['due', ...LEAD_SORTS]}
          onSort={setSort}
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
          <TableSkeleton cols={7} />
        ) : list.error ? (
          <QueryError error={list.error} onRetry={() => list.refetch()} />
        ) : (
          <Table
            selection={selection.header}
            head={[t('columns.lead'), t('columns.callbackTime'), { label: t('columns.score'), num: true }, { label: t('columns.attempts'), num: true }, t('columns.lastCall'), t('columns.status'), '', '']}
          >
            {paging.pageItems.map((c) => {
              const overdue = isDue(c.nextActionAt);
              return (
                <tr key={c.leadId} onClick={() => showLead(c.leadId)} className={rowClass({ selected: lead === c.leadId || selection.has(c.leadId), clickable: true })}>
                  <CheckCell checked={selection.has(c.leadId)} onChange={() => selection.toggle(c.leadId)} />
                  <td className={cellClass}>
                    #{c.leadId} <span className="text-ink-40">· {c.age} · {fmtName(c.job)}</span>
                  </td>
                  <td className={`${cellClass} tabular-nums ${overdue ? 'text-status-danger' : ''}`}>{c.nextActionAt ? fmtDateTime(c.nextActionAt) : '–'}</td>
                  <td className={cellClass}>
                    <ScoreCell score={c.score} />
                  </td>
                  <td className={numCell}>{c.attemptCount ?? 0}</td>
                  <td className={`${cellClass} tabular-nums`}>{c.lastCallAt ? fmtDateTime(c.lastCallAt) : '–'}</td>
                  <td className={cellClass}>
                    {overdue ? <StatusLabel tone="danger">{t('callbacks.statusOverdue')}</StatusLabel> : <StatusLabel tone="warning">{t('callbacks.statusScheduled')}</StatusLabel>}
                  </td>
                  <td className={`${cellClass} text-right`} onClick={(e) => e.stopPropagation()}>
                    <button type="button" className="btn-primary h-7" onClick={() => claim.mutate(c.leadId)} disabled={claim.isPending}>
                      <PhoneOutgoing size={14} strokeWidth={ICON.stroke} /> {t('callbacks.callNow')}
                    </button>
                  </td>
                  <MenuCell>
                    <RowMenu
                      items={[
                        { label: t('callbacks.callNow'), icon: PhoneOutgoing, onClick: () => claim.mutate(c.leadId) },
                        { label: t('table.openCard'), icon: Eye, onClick: () => showLead(c.leadId) },
                      ]}
                    />
                  </MenuCell>
                </tr>
              );
            })}
            {items.length === 0 && <EmptyRow colSpan={9}>{t('callbacks.empty')}</EmptyRow>}
          </Table>
        )}
        <TableFooter {...paging} />
      </Card>
    </Page>
  );
}
