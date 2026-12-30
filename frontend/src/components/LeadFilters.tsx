import { ArrowUpDown, Check, ListFilter, RotateCcw, Search } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { AgeGroup, AgentRef, Channel, LeadListItem, LeadStatus } from '../api/types';
import { ICON, Popover, StatusLabel } from './ui';

export const AGE_GROUPS: AgeGroup[] = ['17-25', '26-35', '36-45', '46-55', '56-65', '65+'];
export const STATUSES: LeadStatus[] = ['waiting', 'in_progress', 'callback', 'called', 'skipped'];

export interface FilterValues {
  status?: LeadStatus;
  agentId?: number;
  channel?: Channel;
  ageGroup?: AgeGroup;
  minPct?: string; // score range in percent, as typed
  maxPct?: string;
  search?: string;
}

export type LeadSort = 'due' | 'score_desc' | 'score_asc' | 'lead' | 'attempts' | 'last_call';
export const LEAD_SORTS: Exclude<LeadSort, 'due'>[] = ['score_desc', 'score_asc', 'lead', 'attempts', 'last_call'];

/** Client-side ordering, for lists that are loaded completely (callbacks). */
export function sortLeads(items: LeadListItem[], sort: LeadSort) {
  const list = [...items];
  const time = (s?: string | null) => (s ? new Date(s).getTime() : 0);
  switch (sort) {
    case 'due':
      return list.sort((a, b) => time(a.nextActionAt) - time(b.nextActionAt));
    case 'score_asc':
      return list.sort((a, b) => a.score - b.score);
    case 'lead':
      return list.sort((a, b) => a.leadId - b.leadId);
    case 'attempts':
      return list.sort((a, b) => (b.attemptCount ?? 0) - (a.attemptCount ?? 0));
    case 'last_call':
      return list.sort((a, b) => time(b.lastCallAt) - time(a.lastCallAt));
    default:
      return list.sort((a, b) => b.score - a.score);
  }
}

/** Score range typed in percent → 0–1 for the API (empty or invalid → undefined). */
export function pctToScore(v?: string) {
  if (v === undefined || v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), 100) / 100 : undefined;
}

export function LeadStatusText({ status }: { status: LeadStatus }) {
  const { t } = useTranslation();
  const map: Record<string, ['success' | 'info' | 'warning' | 'neutral' | 'purple', string]> = {
    waiting: ['info', t('status.waiting')],
    in_progress: ['purple', t('status.inProgress')],
    callback: ['warning', t('status.callback')],
    called: ['success', t('status.called')],
    skipped: ['neutral', t('status.skipped')],
  };
  const [tone, label] = map[status] ?? ['neutral', status];
  return <StatusLabel tone={tone}>{label}</StatusLabel>;
}

/**
 * Table toolbar: filter button (opens the filter row), sort menu,
 * an optional slot for bulk actions, and the search box on the right.
 */
export default function LeadFilters({
  value,
  onChange,
  agents,
  showStatus = false,
  sort,
  sorts = LEAD_SORTS,
  onSort,
  actions,
}: {
  value: FilterValues;
  onChange: (v: FilterValues) => void;
  agents?: AgentRef[];
  showStatus?: boolean;
  sort?: LeadSort;
  sorts?: LeadSort[];
  onSort?: (s: LeadSort) => void;
  actions?: ReactNode;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const set = (patch: Partial<FilterValues>) => onChange({ ...value, ...patch });
  const active = [value.status, value.agentId, value.channel, value.ageGroup, value.minPct, value.maxPct].filter((v) => v !== undefined && v !== '').length;

  return (
    <div className="flex shrink-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={`icon-btn relative size-9 ${open ? 'bg-hover' : 'bg-bg-2'}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t('table.filters')} title={t('table.filters')}>
          <ListFilter size={ICON.sm} strokeWidth={ICON.stroke} />
          {active > 0 && <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-80 bg-lime text-[10px] font-semibold text-on-lime">{active}</span>}
        </button>
        {sort && onSort && (
          <Popover label={t('table.sort')} trigger={<ArrowUpDown size={ICON.sm} strokeWidth={ICON.stroke} />} align="start" className="icon-btn size-9 bg-bg-2">
            {(close) =>
              sorts.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="menuitemradio"
                  aria-checked={sort === s}
                  className="menu-item"
                  onClick={() => {
                    onSort(s);
                    close();
                  }}
                >
                  <span className="w-3.5">{sort === s && <Check size={14} strokeWidth={ICON.stroke} />}</span>
                  {t(`table.sorts.${s}`)}
                </button>
              ))
            }
          </Popover>
        )}
        {actions && <div className="ml-2 flex items-center gap-2 border-l-hair border-ink-10 pl-3">{actions}</div>}
        <label className="ml-auto flex h-9 items-center gap-2 rounded-80 border-hair border-line bg-field px-3.5 text-ink-40 focus-within:border-accent">
          <Search size={14} strokeWidth={ICON.stroke} />
          <input
            className="w-40 bg-transparent text-xs text-ink outline-none placeholder:text-ink-20"
            placeholder={t('queue.searchPlaceholder')}
            aria-label={t('queue.searchPlaceholder')}
            value={value.search ?? ''}
            onChange={(e) => set({ search: e.target.value })}
          />
        </label>
      </div>

      {open && (
        <div className="flex flex-wrap items-center gap-2">
          {showStatus && (
            <select className="select" value={value.status ?? ''} onChange={(e) => set({ status: (e.target.value || undefined) as LeadStatus | undefined })} aria-label={t('columns.status')}>
              <option value="">{t('monitor.allStatuses')}</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`status.${s === 'in_progress' ? 'inProgress' : s}`)}
                </option>
              ))}
            </select>
          )}
          {agents && (
            <select className="select" value={value.agentId ?? ''} onChange={(e) => set({ agentId: e.target.value ? Number(e.target.value) : undefined })} aria-label={t('columns.agent')}>
              <option value="">{t('monitor.allAgents')}</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          )}
          <select className="select" value={value.channel ?? ''} onChange={(e) => set({ channel: (e.target.value || undefined) as Channel | undefined })} aria-label={t('filters.channel')}>
            <option value="">{t('filters.allChannels')}</option>
            <option value="cellular">{t('common.cellular')}</option>
            <option value="telephone">{t('common.telephone')}</option>
          </select>
          <select className="select" value={value.ageGroup ?? ''} onChange={(e) => set({ ageGroup: (e.target.value || undefined) as AgeGroup | undefined })} aria-label={t('filters.ageGroup')}>
            <option value="">{t('filters.allAges')}</option>
            {AGE_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <input type="number" min={0} max={100} className="select w-32" placeholder={t('queue.minScore')} aria-label={t('queue.minScore')} value={value.minPct ?? ''} onChange={(e) => set({ minPct: e.target.value })} />
          <input type="number" min={0} max={100} className="select w-32" placeholder={t('queue.maxScore')} aria-label={t('queue.maxScore')} value={value.maxPct ?? ''} onChange={(e) => set({ maxPct: e.target.value })} />
          {active > 0 && (
            <button type="button" className="btn-ghost h-9 px-3 text-xs" onClick={() => onChange({ search: value.search })}>
              <RotateCcw size={14} strokeWidth={ICON.stroke} /> {t('filters.reset')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
