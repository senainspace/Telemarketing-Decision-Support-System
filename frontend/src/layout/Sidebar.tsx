import { PhoneCall } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { useUser } from '../auth/AuthContext';
import { APP_ROUTES, NAV_GROUPS } from '../auth/routes';
import { ICON } from '../components/ui';

export default function Sidebar() {
  const { t } = useTranslation();
  const user = useUser();
  const routes = APP_ROUTES.filter((r) => r.roles.includes(user.role));

  return (
    <aside className="flex w-full min-w-0 flex-col gap-6 overflow-y-auto px-4 py-4">
      <div className="flex items-center gap-2.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-14 bg-lime text-on-lime">
          <PhoneCall size={18} strokeWidth={2} />
        </span>
        <span className="text-title font-semibold leading-tight">{t('app.name')}</span>
      </div>

      {NAV_GROUPS.map((group) => {
        const items = routes.filter((r) => r.group === group);
        if (!items.length) return null;
        return (
          <nav key={group} className="flex flex-col gap-2" aria-label={t(`nav.group.${group}`)}>
            <p className="px-1 text-xs text-ink-40">{t(`nav.group.${group}`)}</p>
            {items.map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `flex h-menu-item shrink-0 items-center gap-2.5 rounded-80 px-4 text-label font-medium transition-colors ${
                    isActive ? 'bg-lime text-on-lime' : 'bg-surface hover:bg-hover'
                  }`
                }
              >
                <Icon size={ICON.md} strokeWidth={ICON.stroke} className="shrink-0" />
                <span className="truncate">{t(label)}</span>
              </NavLink>
            ))}
          </nav>
        );
      })}

      <p className="mt-auto px-1 text-xs text-ink-40">{t('app.dataSource')}</p>
    </aside>
  );
}
