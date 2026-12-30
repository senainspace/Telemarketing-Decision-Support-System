import { useQuery } from '@tanstack/react-query';
import { CornerDownLeft, FileText, Search, User } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useUser } from '../auth/AuthContext';
import { APP_ROUTES } from '../auth/routes';
import { ICON, fmtPct } from '../components/ui';
import { useLayout } from './RightPanelContext';

interface Item {
  id: string;
  icon: typeof Search;
  label: string;
  hint?: string;
  run: () => void;
}

/** Ctrl+K / Cmd+K: go to a page or find a lead (the lead opens in the right panel). */
export default function CommandPalette() {
  const { paletteOpen, setPaletteOpen } = useLayout();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(!paletteOpen);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paletteOpen, setPaletteOpen]);

  return paletteOpen ? createPortal(<Palette onClose={() => setPaletteOpen(false)} />, document.body) : null;
}

function Palette({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const user = useUser();
  const navigate = useNavigate();
  const { showLead } = useLayout();
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const q = useDeferredValue(text.trim());
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => inputRef.current?.focus(), []);

  const leads = useQuery({
    queryKey: ['calls', 'palette', q],
    queryFn: () => api.listLeads({ tab: 'all', search: q }),
    enabled: q.length >= 2 || /^\d+$/.test(q),
    staleTime: 10_000,
    retry: false,
    meta: { silent: true },
  });

  const items = useMemo<Item[]>(() => {
    const lower = q.toLowerCase();
    const pages: Item[] = APP_ROUTES.filter((r) => r.roles.includes(user.role))
      .filter((r) => !lower || t(r.label).toLowerCase().includes(lower))
      .map((r) => ({ id: r.path, icon: FileText, label: t(r.label), hint: t(`nav.group.${r.group}`), run: () => navigate(r.path) }));
    const found: Item[] = (leads.data?.items ?? []).slice(0, 6).map((l) => ({
      id: `lead-${l.leadId}`,
      icon: User,
      label: `#${l.leadId} · ${l.job}, ${l.age}`,
      hint: fmtPct(l.score),
      run: () => showLead(l.leadId),
    }));
    return [...pages, ...found];
  }, [q, user.role, leads.data, t, navigate, showLead]);

  useEffect(() => setActive(0), [q]);

  const run = (item?: Item) => {
    if (!item) return;
    onClose();
    item.run();
  };

  const pageCount = items.filter((i) => !i.id.startsWith('lead-')).length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-[rgb(var(--overlay))] p-4 pt-[12vh]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('palette.open')}
        className="w-full max-w-lg animate-pop-in overflow-hidden rounded-26 border-hair border-line bg-surface shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
          else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, items.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === 'Enter') {
            e.preventDefault();
            run(items[active]);
          }
        }}
      >
        <label className="flex h-14 items-center gap-2.5 border-b-hair border-line px-5">
          <Search size={ICON.sm} strokeWidth={ICON.stroke} className="text-ink-40" />
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('palette.placeholder')}
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-ink-20"
            aria-label={t('palette.placeholder')}
          />
          <kbd className="kbd">Esc</kbd>
        </label>
        <ul className="max-h-80 overflow-y-auto p-2" role="listbox">
          {pageCount > 0 && <li className="px-3 pb-1 pt-1 text-xs text-ink-40">{t('palette.pages')}</li>}
          {items.map((item, i) => (
            <li key={item.id}>
              {i === pageCount && <p className="px-3 pb-1 pt-3 text-xs text-ink-40">{t('palette.leads')}</p>}
              <button
                type="button"
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => run(item)}
                className={`flex h-10 w-full items-center gap-2.5 rounded-14 px-3 text-left text-label ${i === active ? 'bg-bg-2' : ''}`}
              >
                <item.icon size={14} strokeWidth={ICON.stroke} className="text-ink-40" />
                <span className="flex-1 truncate">{item.label}</span>
                {item.hint && <span className="text-xs text-ink-40">{item.hint}</span>}
                {i === active && <CornerDownLeft size={12} strokeWidth={ICON.stroke} className="text-ink-40" />}
              </button>
            </li>
          ))}
          {items.length === 0 && <li className="px-2 py-6 text-center text-xs text-ink-40">{leads.isFetching ? t('app.loading') : t('palette.noResults')}</li>}
          {leads.isFetching && items.length > 0 && <li className="px-2 py-2 text-xs text-ink-40">{t('palette.searchingLeads')}</li>}
        </ul>
      </div>
    </div>
  );
}
