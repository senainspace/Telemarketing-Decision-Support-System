import { AlertTriangle, ArrowDownRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, Inbox, Minus, MoreHorizontal, RotateCw, type LucideIcon } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

// Icon sizes and stroke (thin line icons)
export const ICON = { sm: 16, md: 18, stroke: 1.5 } as const;

export const fmtPct = (v: number, digits = 0) => `${(v * 100).toFixed(digits)}%`;
/** Thousands separators; keeps up to 2 decimals unless a fixed number of digits is given. */
export const fmtNum = (v: number, digits?: number) =>
  v.toLocaleString('en-US', digits === undefined ? { maximumFractionDigits: 2 } : { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const fmtTrend = (v: number) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(2)}%`;
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' });
/** "Just now", "5 min. ago", "3 hr. ago", "yesterday"… */
export function fmtAgo(iso: string, now = Date.now()) {
  const sec = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(sec);
  if (abs < 45) return 'Just now';
  if (abs < 3600) return rtf.format(Math.round(sec / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(sec / 3600), 'hour');
  if (abs < 7 * 86400) return rtf.format(Math.round(sec / 86400), 'day');
  return fmtDateTime(iso);
}

export const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

type Tone = 'success' | 'danger' | 'info' | 'warning' | 'purple' | 'neutral';

const TONE: Record<Tone, string> = {
  success: 'border-status-success/45 text-status-success',
  danger: 'border-status-danger/45 text-status-danger',
  info: 'border-status-info/45 text-status-info',
  warning: 'border-status-warning/45 text-status-warning',
  purple: 'border-status-purple/45 text-status-purple',
  neutral: 'border-line text-ink-40',
};

/** Status as an outlined pill. */
export function StatusLabel({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge ${TONE[tone]}`}>{children}</span>;
}

/** Round avatar with initials. */
export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-80 bg-bg-2 font-semibold text-accent ${size === 'sm' ? 'size-7 text-[11px]' : 'size-8 text-xs'}`}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

/** Page wrapper with the shared section gap. `fill` makes the page exactly as tall as the screen so a card can scroll inside. */
export function Page({ children, fill = false }: { children: ReactNode; fill?: boolean }) {
  return <div className={`flex flex-col gap-section ${fill ? 'h-full min-h-[560px]' : ''}`}>{children}</div>;
}

/** Page title row (28px medium) with optional controls. */
export function PageTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="-mb-1 flex min-h-7 shrink-0 flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-medium">{children}</h1>
      {right}
    </div>
  );
}

/**
 * KPI card: label on top, number with the trend (or a hint) next to it. `value` undefined shows a skeleton.
 * `highlight` gives the lime fill; use it for the most important number, once per page.
 */
export function KpiCard({
  label,
  value,
  trend,
  hint,
  highlight = false,
}: {
  label: string;
  value: ReactNode | undefined;
  trend?: number | null;
  hint?: ReactNode;
  highlight?: boolean;
}) {
  const hasTrend = trend !== undefined && trend !== null;
  const Icon = hasTrend && trend < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <div className={`flex h-kpi min-w-0 flex-col justify-between rounded-26 p-card ${highlight ? 'bg-lime text-on-lime' : 'bg-surface'}`}>
      <p className={`truncate text-xs font-medium ${highlight ? 'text-on-lime/75' : 'text-ink-40'}`}>{label}</p>
      <div className="flex items-center justify-between gap-2">
        {value === undefined ? <span className="skeleton h-6 w-16" /> : <p className="truncate text-kpi font-medium tabular-nums">{value}</p>}
        {hasTrend ? (
          <span className={`flex shrink-0 items-center gap-1 text-xs font-semibold tabular-nums ${highlight ? '' : trend < 0 ? 'text-status-danger' : 'text-status-success'}`}>
            {fmtTrend(trend)}
            <Icon size={14} strokeWidth={ICON.stroke} />
          </span>
        ) : (
          hint && <span className={`truncate text-xs ${highlight ? 'text-on-lime/75' : 'text-ink-40'}`}>{hint}</span>
        )}
      </div>
    </div>
  );
}

/** One row of equally wide KPI cards (wraps on small screens). */
export function KpiRow({ children, cols }: { children: ReactNode; cols?: 2 }) {
  return (
    <div className={`grid shrink-0 grid-cols-1 gap-gap sm:grid-cols-2 ${cols === 2 ? '' : 'lg:auto-cols-fr lg:grid-flow-col'}`}>{children}</div>
  );
}

/** Card (26px radius, 22px padding, no border or shadow). `fill` lets it take the remaining height; its table scrolls inside. */
export function Card({
  title,
  right,
  children,
  className = '',
  fill = false,
}: {
  title?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  fill?: boolean;
}) {
  return (
    <section className={`card flex min-w-0 flex-col gap-4 ${fill ? 'min-h-0 flex-1' : ''} ${className}`}>
      {(title || right) && <SectionTitle right={right}>{title}</SectionTitle>}
      {children}
    </section>
  );
}

/** Card title: 17px semibold with optional controls on the right. */
export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex min-h-6 shrink-0 flex-wrap items-center justify-between gap-2">
      <h2 className="text-title font-semibold">{children}</h2>
      {right}
    </div>
  );
}

/** Small heading inside the customer card and the right panel. */
export function PanelTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 pb-2">
      <h3 className="text-sm font-semibold">{children}</h3>
      {right}
    </div>
  );
}

/** Legend entry: a dot (bars, donut) or a short solid / dashed line (line charts). */
export function LegendItem({ color, label, shape = 'dot', dash }: { color: string; label: ReactNode; shape?: 'dot' | 'line'; dash?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ink-80">
      {shape === 'line' ? (
        <svg width="24" height="6" aria-hidden className="shrink-0">
          <line x1="1" y1="3" x2="23" y2="3" stroke={color} strokeWidth="2" strokeLinecap="round" strokeDasharray={dash} />
        </svg>
      ) : (
        <span className="inline-block size-2 shrink-0 rounded-80" style={{ background: color }} />
      )}
      {label}
    </span>
  );
}

/** Filter toolbar: a pill-shaped strip on the page, or a tinted one inside a card. */
export function Toolbar({ children, onPage = false }: { children: ReactNode; onPage?: boolean }) {
  return (
    <div className={`flex shrink-0 flex-wrap items-center gap-2 rounded-26 p-2 ${onPage ? 'bg-surface pr-4' : 'bg-bg-2'}`}>{children}</div>
  );
}

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

export type Column = string | { label: ReactNode; num?: boolean; width?: string };

/**
 * Table: 42px rows, sticky header, hover highlight. `headBg` matches the header to the box the table is in.
 * `scroll` makes it fill its card and scroll inside; a max-height in `className` gives a fixed-height table.
 * `selection` adds the header checkbox (rows add <CheckCell />).
 */
export function Table({
  head,
  children,
  scroll = false,
  className = '',
  headBg = 'bg-surface',
  selection,
}: {
  head: Column[];
  children: ReactNode;
  scroll?: boolean;
  className?: string;
  headBg?: string;
  selection?: { all: boolean; some: boolean; toggleAll: () => void };
}) {
  return (
    <div className={`-mx-1 overflow-auto ${scroll ? 'min-h-0 flex-1' : ''} ${className}`}>
      <table className="w-full border-collapse text-left text-label">
        <thead>
          <tr>
            {selection && (
              <th className={`sticky top-0 z-[1] h-9 w-8 border-b border-ink-10 pl-1 ${headBg}`}>
                <Checkbox checked={selection.all} indeterminate={!selection.all && selection.some} onChange={selection.toggleAll} label="Select all" />
              </th>
            )}
            {head.map((h, i) => {
              const c = typeof h === 'object' && h !== null && 'label' in h ? h : { label: h as ReactNode };
              return (
                <th
                  key={i}
                  style={c.width ? { width: c.width } : undefined}
                  className={`sticky top-0 z-[1] h-9 whitespace-nowrap border-b border-ink-10 px-3 text-xs font-regular text-ink-40 first:pl-1 ${headBg} ${c.num ? 'text-right' : ''}`}
                >
                  {c.label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export const cellClass = 'h-row whitespace-nowrap border-b border-ink-4 px-3 first:pl-1';
/** Numeric cell: right-aligned tabular figures. */
export const numCell = `${cellClass} text-right tabular-nums`;
/** Row classes: hover highlight, selected and clickable states. */
export const rowClass = (opts: { selected?: boolean; clickable?: boolean } = {}) =>
  `group transition-colors ${opts.selected ? 'bg-ink-4' : 'hover:bg-surface-3'} ${opts.clickable ? 'cursor-pointer' : ''}`;

/** Square checkbox (lime when checked). */
export function Checkbox({ checked, indeterminate = false, onChange, label }: { checked: boolean; indeterminate?: boolean; onChange: () => void; label: string }) {
  const on = checked || indeterminate;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={`flex size-4 items-center justify-center rounded-4 border-hair transition-colors ${on ? 'border-accent bg-lime text-on-lime' : 'border-ink-20 bg-field hover:border-ink-40'}`}
    >
      {checked ? <Check size={12} strokeWidth={2.5} /> : indeterminate ? <Minus size={12} strokeWidth={2.5} /> : null}
    </button>
  );
}

export function CheckCell({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <td className="h-row w-8 border-b border-ink-4 pl-1" onClick={(e) => e.stopPropagation()}>
      <Checkbox checked={checked} onChange={onChange} label="Select row" />
    </td>
  );
}

/** Selection state for a list of row ids (cleared when the ids change). */
export function useSelection<T extends string | number>(ids: T[]) {
  const [selected, setSelected] = useState<Set<T>>(new Set());
  const key = ids.join(',');
  useEffect(() => setSelected(new Set()), [key]);
  return {
    selected,
    count: selected.size,
    has: (id: T) => selected.has(id),
    toggle: (id: T) =>
      setSelected((s) => {
        const n = new Set(s);
        if (n.has(id)) n.delete(id);
        else n.add(id);
        return n;
      }),
    clear: () => setSelected(new Set()),
    header: {
      all: ids.length > 0 && ids.every((id) => selected.has(id)),
      some: ids.some((id) => selected.has(id)),
      toggleAll: () => setSelected((s) => (ids.every((id) => s.has(id)) ? new Set() : new Set(ids))),
    },
  };
}

/** Client-side paging; goes back to page 1 when the list changes. */
export function usePagination<T>(items: T[], pageSize = 25) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  useEffect(() => setPage(1), [items.length, pageSize]);
  const current = Math.min(page, pageCount);
  const pageItems = useMemo(() => items.slice((current - 1) * pageSize, current * pageSize), [items, current, pageSize]);
  return { page: current, setPage, pageCount, pageItems, total: items.length, pageSize };
}

/** Page buttons under a table (1 2 3 … < >). */
export function Pagination({ page, pageCount, setPage }: { page: number; pageCount: number; setPage: (p: number) => void }) {
  if (pageCount <= 1) return null;
  const pages: (number | '…')[] = [];
  for (let p = 1; p <= pageCount; p++) {
    if (p === 1 || p === pageCount || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== '…') pages.push('…');
  }
  const btn = 'flex h-8 min-w-8 items-center justify-center rounded-80 px-2 text-xs tabular-nums transition-colors';
  return (
    <nav className="flex shrink-0 items-center justify-end gap-1" aria-label="Pagination">
      <button type="button" className={`${btn} hover:bg-hover disabled:opacity-30`} onClick={() => setPage(page - 1)} disabled={page === 1} aria-label="Previous page">
        <ChevronLeft size={14} strokeWidth={ICON.stroke} />
      </button>
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`e${i}`} className="px-1 text-xs text-ink-40">
            …
          </span>
        ) : (
          <button key={p} type="button" className={`${btn} ${p === page ? 'bg-lime font-semibold text-on-lime' : 'hover:bg-hover'}`} onClick={() => setPage(p)} aria-current={p === page ? 'page' : undefined}>
            {p}
          </button>
        ),
      )}
      <button type="button" className={`${btn} hover:bg-hover disabled:opacity-30`} onClick={() => setPage(page + 1)} disabled={page === pageCount} aria-label="Next page">
        <ChevronRight size={14} strokeWidth={ICON.stroke} />
      </button>
    </nav>
  );
}

/** Table footer: "1–25 of 312" on the left and the page buttons on the right. */
export function TableFooter({ page, pageCount, setPage, total, pageSize, children }: ReturnType<typeof usePagination<unknown>> & { children?: ReactNode }) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
      <span className="text-xs tabular-nums text-ink-40">
        {from}–{to} of {fmtNum(total)}
        {children}
      </span>
      <Pagination page={page} pageCount={pageCount} setPage={setPage} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Popover menus
// ---------------------------------------------------------------------------

/**
 * Popover anchored to a trigger, rendered in a portal with fixed position so it is never clipped
 * by a scrolling table. Closes on outside click, Esc and scroll.
 */
export function Popover({
  trigger,
  children,
  align = 'end',
  label,
  className = 'icon-btn',
}: {
  trigger: ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'start' | 'end';
  label: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number }>({ top: 0 });
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const below = r.bottom + 4;
    const height = menu.current?.offsetHeight ?? 0;
    const top = below + height > window.innerHeight - 8 ? Math.max(8, r.top - height - 4) : below;
    setPos(align === 'end' ? { top, right: window.innerWidth - r.right } : { top, left: r.left });
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e.type === 'keydown' && (e as KeyboardEvent).key !== 'Escape') return;
      if (e.type === 'mousedown' && (menu.current?.contains(e.target as Node) || btn.current?.contains(e.target as Node))) return;
      setOpen(false);
    };
    const onScroll = (e: Event) => {
      if (!menu.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={className}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        {trigger}
      </button>
      {open &&
        createPortal(
          <div ref={menu} role="menu" className="menu fixed" style={pos} onClick={(e) => e.stopPropagation()}>
            {children(() => setOpen(false))}
          </div>,
          document.body,
        )}
    </>
  );
}

/** "…" menu at the end of a table row. */
export function RowMenu({ items }: { items: { label: string; icon?: LucideIcon; onClick: () => void; disabled?: boolean }[] }) {
  return (
    <Popover label="Row actions" trigger={<MoreHorizontal size={ICON.sm} strokeWidth={ICON.stroke} />} className="icon-btn text-ink-40 group-hover:text-ink">
      {(close) =>
        items.map(({ label, icon: Icon, onClick, disabled }) => (
          <button
            key={label}
            type="button"
            role="menuitem"
            className="menu-item"
            disabled={disabled}
            onClick={() => {
              close();
              onClick();
            }}
          >
            {Icon && <Icon size={14} strokeWidth={ICON.stroke} className="text-ink-40" />}
            {label}
          </button>
        ))
      }
    </Popover>
  );
}

export function MenuCell({ children }: { children: ReactNode }) {
  return (
    <td className={`${cellClass} w-10 text-right`} onClick={(e) => e.stopPropagation()}>
      {children}
    </td>
  );
}

// ---------------------------------------------------------------------------
// States
// ---------------------------------------------------------------------------

/** Empty state: icon and a short message. */
export function EmptyState({ children, icon: Icon = Inbox }: { children: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-label text-ink-40">
      <Icon size={22} strokeWidth={ICON.stroke} />
      {children}
    </div>
  );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <EmptyState>{children}</EmptyState>
      </td>
    </tr>
  );
}

/** Grey placeholder block. */
export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return <span className={`skeleton block ${className}`} aria-hidden />;
}

/** Placeholder rows shown while a table loads. */
export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col" role="status" aria-label={t('app.loading')}>
      <div className="flex h-9 items-center gap-4 border-b border-ink-10 px-1">
        {Array.from({ length: cols }, (_, i) => (
          <Skeleton key={i} className="h-2.5 flex-1 opacity-60" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex h-row items-center gap-4 border-b border-ink-4 px-1">
          {Array.from({ length: cols }, (_, i) => (
            <Skeleton key={i} className={`h-3 flex-1 ${i === 0 ? 'max-w-20' : ''}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Placeholder for a chart or text block. */
export function BlockSkeleton({ height = 160 }: { height?: number }) {
  return <span className="skeleton block w-full rounded-18" style={{ height }} aria-hidden />;
}

export function ScoreBar({ score, threshold, label }: { score: number; threshold?: number; label?: string }) {
  return (
    <div className="relative h-1.5 w-full rounded-80 bg-ink-10">
      <div className="absolute inset-y-0 left-0 rounded-80 bg-chart-1" style={{ width: `${score * 100}%` }} />
      {threshold !== undefined && <div className="absolute -top-[3px] h-3 w-0.5 rounded-80 bg-ink" style={{ left: `${threshold * 100}%` }} title={label} />}
    </div>
  );
}

/** Score as a percentage with a small bar. */
export function ScoreCell({ score, threshold }: { score: number; threshold?: number }) {
  return (
    <div className="flex items-center justify-end gap-2">
      <span className="w-9 text-right tabular-nums">{fmtPct(score)}</span>
      <div className="w-14">
        <ScoreBar score={score} threshold={threshold} />
      </div>
    </div>
  );
}

/**
 * Rows with label, value and a small horizontal bar (the template's "Traffic by Website" list).
 * Bar widths are relative to the largest value; `detail` is a grey line under the bar.
 */
export function BarList({
  items,
  format,
  color = 'bg-chart-1',
}: {
  items: { key: string; label: ReactNode; value: number; detail?: string }[];
  format: (v: number) => string;
  color?: string;
}) {
  const max = Math.max(...items.map((i) => i.value), 0.0001);
  return (
    <ul className="flex flex-col gap-3">
      {items.map((i) => (
        <li key={i.key} className="flex flex-col gap-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate text-label capitalize">{i.label}</span>
            <span className="text-label font-semibold tabular-nums">{format(i.value)}</span>
          </span>
          <span className="h-1.5 w-full rounded-80 bg-ink-10" aria-hidden>
            <span className={`block h-full rounded-80 ${color}`} style={{ width: `${Math.max((i.value / max) * 100, 2)}%` }} />
          </span>
          {i.detail && <span className="text-xs text-ink-40">{i.detail}</span>}
        </li>
      ))}
    </ul>
  );
}

export function Spinner({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2 p-3 text-xs text-ink-40">
      <span className="size-3 animate-spin rounded-80 border-2 border-ink-10 border-t-ink" />
      {label ?? t('app.loading')}
    </div>
  );
}

/** Load error inside a card: "Could not load data", the reason and a Retry button. */
export function QueryError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center" role="alert">
      <AlertTriangle size={22} strokeWidth={ICON.stroke} className="text-status-danger" />
      <p className="text-label font-semibold">{t('app.loadError')}</p>
      <p className="max-w-md text-xs text-ink-40">{error instanceof Error ? error.message : t('app.unexpectedError')}</p>
      <button type="button" className="btn-outline mt-1 h-8 text-xs" onClick={onRetry}>
        <RotateCw size={14} strokeWidth={ICON.stroke} /> {t('app.retry')}
      </button>
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  const { t } = useTranslation();
  return (
    <p className="rounded-14 bg-status-danger-bg px-3 py-2 text-xs text-status-danger" role="alert">
      {error instanceof Error ? error.message : t('app.unexpectedError')}
    </p>
  );
}

/** Tabs as chips: the active one is lime. */
export function TextTabs<T extends string>({ value, options, onChange, size = 'md' }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; size?: 'sm' | 'md' }) {
  return (
    <div className={`flex flex-wrap items-center ${size === 'sm' ? 'gap-1' : 'gap-2'}`} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-80 tracking-normal transition-colors ${size === 'sm' ? 'h-8 px-3 text-xs' : 'h-9 px-4 text-label'} ${
            value === o.value ? 'bg-lime font-semibold text-on-lime' : 'bg-bg-2 font-medium text-ink-80 hover:bg-hover'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Small segmented control used for filters and periods. */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-0.5 rounded-80 bg-bg-2 p-1" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          onClick={() => onChange(o.value)}
          className={`h-7 whitespace-nowrap rounded-80 px-3 text-xs transition-colors ${value === o.value ? 'bg-lime font-semibold text-on-lime' : 'text-ink-40 hover:text-ink'}`}
          aria-selected={value === o.value}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
