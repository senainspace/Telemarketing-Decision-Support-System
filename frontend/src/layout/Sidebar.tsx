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
    <aside className="flex w-full min-w-0 flex-col gap-5 overflow-y-auto border-r-hair border-line px-4 py-5">
      <div className="flex items-center gap-2 px-1">
        <span className="flex size-6 items-center justify-center rounded-80 bg-ink text-on-ink">
          <PhoneCall size={12} strokeWidth={2} />
        </span>
        <span className="truncate text-label font-semibold">{t('app.name')}</span>
      </div>

      {NAV_GROUPS.map((group) => {
        const items = routes.filter((r) => r.group === group);
        if (!items.length) return null;
        return (
          <nav key={group} className="flex flex-col gap-0.5" aria-label={t(`nav.group.${group}`)}>
            <p className="px-1 pb-1 text-xs text-ink-40">{t(`nav.group.${group}`)}</p>
            {items.map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `relative flex h-menu-item items-center gap-2 rounded-8 px-2 text-label transition-colors ${
                    isActive
                      ? 'bg-ink-4 before:absolute before:left-0 before:top-1/2 before:h-4 before:w-1 before:-translate-y-1/2 before:rounded-80 before:bg-ink'
                      : 'hover:bg-ink-4'
                  }`
                }
              >
                <Icon size={ICON.md} strokeWidth={ICON.stroke} />
                {t(label)}
              </NavLink>
            ))}
          </nav>
        );
      })}

      <p className="mt-auto px-1 text-xs text-ink-20">{t('app.dataSource')}</p>
    </aside>
  );
}
