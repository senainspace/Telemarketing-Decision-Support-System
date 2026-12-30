import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';

/**
 * Layout state shared by the frame: left menu, right panel (feed or a customer card),
 * command palette and the resizable column widths (kept in localStorage).
 */
interface LayoutState {
  narrow: boolean; // phone or small tablet: the menu and the panel open over the page
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  open: boolean; // right panel
  setOpen: (open: boolean) => void;
  toggle: () => void;
  lead: number | null; // customer card shown in the right panel instead of the feed
  showLead: (leadId: number | null) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  panelWidth: number;
  setPanelWidth: (px: number) => void;
  sidebarWidth: number;
  setSidebarWidth: (px: number) => void;
}

const NARROW = '(max-width: 899px)';
const isNarrow = () => window.matchMedia(NARROW).matches;

const LayoutContext = createContext<LayoutState | null>(null);

/** Resizable columns: limits and default widths in px. */
export const PANEL_SIZE = { min: 260, max: 640, default: 320 } as const;
export const SIDEBAR_SIZE = { min: 180, max: 280, default: 200 } as const;
/** From this right-panel width the customer card uses two columns. */
export const PANEL_TWO_COLUMNS = 480;

const clamp = (v: number, size: { min: number; max: number; default: number }) =>
  Number.isFinite(v) ? Math.min(Math.max(Math.round(v), size.min), size.max) : size.default;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

export function RightPanelProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const uid = user?.id ?? 0;

  const [sidebarOpen, setSidebarOpen] = useState(() => !isNarrow() && read('layout.sidebar', true));
  const [open, setOpenState] = useState(() => !isNarrow() && read('layout.panel', window.innerWidth >= 1200));
  const [narrow, setNarrow] = useState(isNarrow);
  const [lead, setLead] = useState<number | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [panelWidth, setPanelWidthState] = useState(() => clamp(read('layout.panelWidth', PANEL_SIZE.default), PANEL_SIZE));
  const [sidebarWidth, setSidebarWidthState] = useState(() => clamp(read('layout.sidebarWidth', SIDEBAR_SIZE.default), SIDEBAR_SIZE));

  // crossing the phone width closes both columns or brings back the saved ones
  useEffect(() => {
    const media = window.matchMedia(NARROW);
    const update = () => {
      setNarrow(media.matches);
      setSidebarOpen(!media.matches && read('layout.sidebar', true));
      setOpenState(!media.matches && read('layout.panel', true));
    };
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  // another user signs in: close the customer card
  useEffect(() => setLead(null), [uid]);

  const setOpen = useCallback((o: boolean) => {
    setOpenState(o);
    if (!isNarrow()) write('layout.panel', o);
  }, []);
  const toggle = useCallback(() => setOpen(!open), [setOpen, open]);
  const setPanelWidth = useCallback((px: number) => {
    const w = clamp(px, PANEL_SIZE);
    setPanelWidthState(w);
    write('layout.panelWidth', w);
  }, []);
  const setSidebarWidth = useCallback((px: number) => {
    const w = clamp(px, SIDEBAR_SIZE);
    setSidebarWidthState(w);
    write('layout.sidebarWidth', w);
  }, []);
  const toggleSidebar = useCallback(() => {
    setSidebarOpen(!sidebarOpen);
    if (!isNarrow()) write('layout.sidebar', !sidebarOpen);
  }, [sidebarOpen]);
  const showLead = useCallback(
    (id: number | null) => {
      setLead(id);
      if (id !== null) setOpen(true);
    },
    [setOpen],
  );

  const value = useMemo(
    () => ({
      narrow,
      sidebarOpen,
      toggleSidebar,
      open,
      setOpen,
      toggle,
      lead,
      showLead,
      paletteOpen,
      setPaletteOpen,
      panelWidth,
      setPanelWidth,
      sidebarWidth,
      setSidebarWidth,
    }),
    [narrow, sidebarOpen, toggleSidebar, open, setOpen, toggle, lead, showLead, paletteOpen, panelWidth, setPanelWidth, sidebarWidth, setSidebarWidth],
  );
  return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
}

export function useLayout() {
  const ctx = useContext(LayoutContext);
  if (!ctx) throw new Error('useLayout must be used inside RightPanelProvider');
  return ctx;
}

/** Right panel controls (kept for pages that only need these). */
export const useRightPanel = useLayout;
