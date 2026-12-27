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

/** The app frame: rounded panel on the outer background with menu | content | right panel. */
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
    <div className="h-full bg-app p-frame">
      <div className="flex h-full overflow-hidden rounded-20 border-hair border-line bg-frame">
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
          <main className="min-h-0 flex-1 overflow-y-auto p-page">
            <Suspense fallback={<Spinner />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
        <div className="relative flex shrink-0">
          <aside
            className={`overflow-hidden ${resizing ? '' : 'transition-[width] duration-200'} ${open ? 'border-l-hair border-line' : ''}`}
            style={{ width: open ? panelWidth : 0 }}
            aria-hidden={!open}
          >
            <div className="h-full overflow-y-auto p-3" style={{ width: panelWidth }}>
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
