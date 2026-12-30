import { Bell, LogOut, Moon, PanelLeft, PanelRight, Search, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth, useUser } from '../auth/AuthContext';
import { APP_ROUTES } from '../auth/routes';
import { Avatar, ICON, Popover } from '../components/ui';
import { useTheme } from '../theme';
import { useNotifications } from './RightFeed';
import { useLayout } from './RightPanelContext';

/** Sun / moon button that switches between the light and dark theme. */
export function ThemeToggle() {
  const { t } = useTranslation();
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  return (
    <button type="button" onClick={toggle} className="icon-btn" aria-label={dark ? t('app.lightTheme') : t('app.darkTheme')} title={dark ? t('app.lightTheme') : t('app.darkTheme')}>
      {dark ? <Sun size={ICON.md} strokeWidth={ICON.stroke} /> : <Moon size={ICON.md} strokeWidth={ICON.stroke} />}
    </button>
  );
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

export default function TopBar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const user = useUser();
  const { logout } = useAuth();
  const { open, toggle, setOpen, showLead, toggleSidebar, sidebarOpen, setPaletteOpen } = useLayout();
  const { unread } = useNotifications();
  const route = APP_ROUTES.find((r) => r.path === pathname);

  return (
    <header className="flex h-header shrink-0 items-center justify-between gap-4 border-b-hair border-line px-page max-md:gap-2 max-md:px-3">
      <div className="flex min-w-0 items-center gap-2">
        <button type="button" className="icon-btn" onClick={toggleSidebar} aria-label={t('layout.toggleMenu')} aria-pressed={sidebarOpen}>
          <PanelLeft size={ICON.md} strokeWidth={ICON.stroke} />
        </button>
        <nav className="ml-2 flex min-w-0 items-center gap-2 text-label" aria-label="Breadcrumb">
          {route && <span className="text-ink-40 max-md:hidden">{t(`nav.group.${route.group}`)}</span>}
          <span className="text-ink-20 max-md:hidden">/</span>
          <span className="truncate">{route ? t(route.label) : ''}</span>
        </nav>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="mr-2 flex h-8 w-52 max-lg:w-40 max-md:hidden items-center gap-2 rounded-8 border-hair border-line bg-field px-2.5 text-label text-ink-40 transition-colors hover:border-ink-20"
          aria-label={t('palette.open')}
        >
          <Search size={14} strokeWidth={ICON.stroke} />
          <span className="flex-1 text-left">{t('palette.search')}</span>
          <kbd className="kbd">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
        </button>

        <ThemeToggle />

        <button
          type="button"
          className="icon-btn relative"
          onClick={() => {
            showLead(null);
            setOpen(true);
            document.getElementById('notifications')?.scrollIntoView({ block: 'start' });
          }}
          aria-label={unread ? t('layout.notificationsUnread', { count: unread }) : t('feed.notifications')}
        >
          <Bell size={ICON.md} strokeWidth={ICON.stroke} />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-80 bg-status-danger px-1 text-[10px] font-semibold leading-none text-on-ink">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>

        <button type="button" onClick={toggle} className={`icon-btn ${open ? '' : 'text-ink-40'}`} aria-label={open ? t('app.closePanel') : t('app.openPanel')} aria-pressed={open}>
          <PanelRight size={ICON.md} strokeWidth={ICON.stroke} />
        </button>

        <Popover
          label={t('layout.userMenu')}
          className="ml-2 flex items-center gap-2 rounded-8 py-1 pl-1 pr-2 text-left transition-colors hover:bg-ink-4"
          trigger={
            <>
              <Avatar name={user.name} />
              <span className="leading-tight max-md:hidden">
                <span className="block text-label">{user.name}</span>
                <span className="block text-xs text-ink-40">{t(`roles.${user.role}`)}</span>
              </span>
            </>
          }
        >
          {(close) => (
            <button
              type="button"
              role="menuitem"
              className="menu-item"
              onClick={() => {
                close();
                logout();
                navigate('/login', { replace: true });
              }}
            >
              <LogOut size={14} strokeWidth={ICON.stroke} className="text-ink-40" />
              {t('auth.logout')}
            </button>
          )}
        </Popover>
      </div>
    </header>
  );
}
