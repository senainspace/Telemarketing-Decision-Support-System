import { Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation } from 'react-router-dom';
import { Spinner } from '../components/ui';
import CommandPalette from './CommandPalette';
import RightFeed from './RightFeed';
import ResizeHandle from './ResizeHandle';
import { PANEL_SIZE, SIDEBAR_SIZE, useLayout } from './RightPanelContext';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

/** The app frame: menu | content | right panel, side by side on the page background. */
export default function AppLayout() {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const { open, showLead, sidebarOpen, panelWidth, setPanelWidth, sidebarWidth, setSidebarWidth } = useLayout();
  const [resizing, setResizing] = useState(false); // no width animation while dragging

  // a customer card opened on another page is closed
  useEffect(() => {
    showLead(null);
  }, [pathname, showLead]);

  return (
    <div className="h-full bg-app">
      <div className="flex h-full overflow-hidden">
        {sidebarOpen && (
          <div className="relative flex shrink-0" style={{ width: sidebarWidth }}>
            <Sidebar />
            <ResizeHandle
              edge="right"
              width={sidebarWidth}
              min={SIDEBAR_SIZE.min}
              max={SIDEBAR_SIZE.max}
              onResize={setSidebarWidth}
              onReset={() => setSidebarWidth(SIDEBAR_SIZE.default)}
              onDragChange={setResizing}
              label={t('layout.resizeMenu')}
            />
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <main className="min-h-0 flex-1 overflow-y-auto px-page pb-page pt-1">
            <Suspense fallback={<Spinner />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
        <div className="relative flex shrink-0">
          <aside
            className={`overflow-hidden ${resizing ? '' : 'transition-[width] duration-200'}`}
            style={{ width: open ? panelWidth : 0 }}
            aria-hidden={!open}
          >
            <div className="h-full overflow-y-auto pb-page pl-1 pr-4 pt-4" style={{ width: panelWidth }}>
              {open && <RightFeed />}
            </div>
          </aside>
          {open && (
            <ResizeHandle
              edge="left"
              width={panelWidth}
              min={PANEL_SIZE.min}
              max={PANEL_SIZE.max}
              onResize={setPanelWidth}
              onReset={() => setPanelWidth(PANEL_SIZE.default)}
              onDragChange={setResizing}
              label={t('layout.resizePanel')}
            />
          )}
        </div>
      </div>
      <CommandPalette />
    </div>
  );
}
