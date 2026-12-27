import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, BadgeCheck, Database, PhoneForwarded, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { api, queryKeys } from '../api/client';
import type { NotificationItem } from '../api/types';
import { useUser } from '../auth/AuthContext';
import CustomerCard from '../components/CustomerCard';
import { Avatar, ICON, PanelTitle, Skeleton, fmtAgo } from '../components/ui';
import { PANEL_TWO_COLUMNS, useLayout } from './RightPanelContext';

const REFRESH = 30_000;

/** Notifications with the unread count; the read state is stored per user in ops.notification_read. */
export function useNotifications() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: queryKeys.notifications, queryFn: api.getNotifications, refetchInterval: REFRESH });
  const items = q.data ?? [];
  const unreadKeys = items.filter((n) => !n.read).map((n) => n.id);
  const mark = useMutation({
    mutationFn: (keys: string[]) => api.markNotificationsRead(keys),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.notifications }),
  });
  const keysKey = unreadKeys.join(',');
  const markRead = useCallback(() => {
    if (keysKey && !mark.isPending) mark.mutate(keysKey.split(','));
  }, [keysKey, mark]);
  return { ...q, items, unread: unreadKeys.length, markRead };
}

const KIND_ICON: Record<NotificationItem['kind'], LucideIcon> = {
  callback_due: PhoneForwarded,
  subscription: BadgeCheck,
  etl: Database,
  etl_failed: AlertTriangle,
};

/** Right panel: a customer card when one is selected, otherwise Notifications, Activities and Team. */
export default function RightFeed() {
  const { lead, showLead, panelWidth } = useLayout();
  const { t } = useTranslation();

  if (lead !== null)
    return (
      <div className="flex flex-col gap-3">
        <button type="button" className="btn-ghost -ml-2 self-start px-2 text-xs text-ink-40" onClick={() => showLead(null)}>
          <ArrowLeft size={14} strokeWidth={ICON.stroke} /> {t('feed.back')}
        </button>
        <CustomerCard leadId={lead} readOnly twoColumn={panelWidth > PANEL_TWO_COLUMNS} />
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <Notifications />
      <Activities />
      <Team />
    </div>
  );
}

function Notifications() {
  const { t } = useTranslation();
  const user = useUser();
  const navigate = useNavigate();
  const { showLead } = useLayout();
  const { items, isLoading, unread, markRead } = useNotifications();

  // opening the panel counts as reading the notifications
  useEffect(() => {
    if (unread > 0) {
      const id = window.setTimeout(markRead, 1500);
      return () => window.clearTimeout(id);
    }
  }, [unread, markRead]);

  const text = (n: NotificationItem) => {
    switch (n.kind) {
      case 'callback_due':
        return user.role === 'agent' || !n.agentName ? t('feed.callbackDue', { id: n.leadId }) : t('feed.callbackDueFor', { id: n.leadId, name: n.agentName });
      case 'subscription':
        return t('feed.subscription', { name: n.agentName, id: n.leadId });
      case 'etl':
        return t('feed.etl', { count: n.rows ?? 0 });
      default:
        return t('feed.etlFailed');
    }
  };
  const open = (n: NotificationItem) => {
    if (n.kind === 'callback_due' && user.role === 'agent') navigate('/callbacks');
    else if (n.kind.startsWith('etl')) user.role === 'admin' && navigate('/pipeline');
    else if (n.leadId) showLead(n.leadId);
  };

  return (
    <section id="notifications" className="rounded-16 border-hair border-line bg-surface p-4">
      <PanelTitle>{t('feed.notifications')}</PanelTitle>
      {isLoading ? (
        <FeedSkeleton />
      ) : items.length === 0 ? (
        <p className="py-1 text-xs text-ink-40">{t('feed.noNotifications')}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {items.slice(0, 6).map((n) => {
            const Icon = KIND_ICON[n.kind];
            return (
              <li key={n.id}>
                <button type="button" className="-mx-1 flex w-[calc(100%+8px)] items-start gap-2 rounded-8 p-1 text-left hover:bg-ink-4" onClick={() => open(n)}>
                  <span className={`flex size-7 shrink-0 items-center justify-center rounded-8 text-ink ${n.kind === 'etl_failed' ? 'bg-status-danger-bg' : n.kind === 'subscription' ? 'bg-accent-indigo' : 'bg-accent-blue'}`}>
                    <Icon size={14} strokeWidth={ICON.stroke} />
                  </span>
                  <span className="min-w-0">
                    <span className={`line-clamp-2 block text-label leading-snug ${n.read ? "" : "font-semibold"}`}>{text(n)}</span>
                    <span className="mt-0.5 block text-xs text-ink-40">{fmtAgo(n.time)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Activities() {
  const { t } = useTranslation();
  const { showLead } = useLayout();
  const q = useQuery({ queryKey: queryKeys.activity, queryFn: () => api.getActivity(10), refetchInterval: REFRESH });
  const items = q.data ?? [];

  return (
    <section className="rounded-16 border-hair border-line bg-surface p-4">
      <PanelTitle>{t('feed.activities')}</PanelTitle>
      {q.isLoading ? (
        <FeedSkeleton />
      ) : items.length === 0 ? (
        <p className="py-1 text-xs text-ink-40">{t('feed.noActivity')}</p>
      ) : (
        <ul className="relative flex flex-col gap-1">
          {items.map((a, i) => (
            <li key={a.callId} className="relative">
              {/* timeline line between avatars, as in the template */}
              {i < items.length - 1 && <span className="absolute left-[15px] top-9 h-[calc(100%-28px)] w-px bg-ink-10" aria-hidden />}
              <button type="button" className="-mx-1 flex w-[calc(100%+8px)] items-start gap-2 rounded-8 p-1 text-left hover:bg-ink-4" onClick={() => showLead(a.leadId)}>
                <Avatar name={a.agentName} size="sm" />
                <span className="min-w-0">
                  <span className="line-clamp-2 block text-label leading-snug">
                    {t('feed.activity', { name: a.agentName, id: a.leadId, outcome: t(`card.outcomes.${a.outcome}`) })}
                  </span>
                  <span className="mt-0.5 block text-xs text-ink-40">{fmtAgo(a.time)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Agents with today's calls (managers and admins only). */
function Team() {
  const { t } = useTranslation();
  const user = useUser();
  const enabled = user.role !== 'agent';
  const q = useQuery({ queryKey: queryKeys.queueStats, queryFn: api.getQueueStats, enabled, refetchInterval: REFRESH });
  if (!enabled) return null;
  const agents = q.data?.agents ?? [];

  return (
    <section className="rounded-16 border-hair border-line bg-surface p-4">
      <PanelTitle>{t('feed.team')}</PanelTitle>
      {q.isLoading ? (
        <FeedSkeleton />
      ) : agents.length === 0 ? (
        <p className="py-1 text-xs text-ink-40">{t('team.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {agents.map((a) => (
            <li key={a.agentId} className="flex h-8 items-center gap-2">
              <Avatar name={a.name} size="sm" />
              <span className="flex-1 truncate text-label">{a.name}</span>
              <span className="text-xs tabular-nums text-ink-40" title={t('feed.callsToday')}>
                {t('feed.calls', { count: a.calls })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-2">
          <Skeleton className="size-6 shrink-0" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3 w-4/5" />
            <Skeleton className="h-2.5 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
