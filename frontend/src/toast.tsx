import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useEffect, useSyncExternalStore } from 'react';
import { ICON } from './components/ui';

type ToastTone = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

// Small module-level store so toasts can also be raised outside components (e.g. the query client).
let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function push(message: string, tone: ToastTone) {
  const id = nextId++;
  items = [...items.slice(-3), { id, message, tone }];
  emit();
  window.setTimeout(() => dismiss(id), tone === 'error' ? 6000 : 3500);
}

function dismiss(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

export const toast = {
  success: (message: string) => push(message, 'success'),
  error: (message: string) => push(message, 'error'),
  info: (message: string) => push(message, 'info'),
};

/** Bottom-right stack of short notifications. */
export function Toaster() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => items,
  );

  // Esc closes the newest toast
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && items.length) dismiss(items[items.length - 1].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-80 flex-col gap-2" role="status" aria-live="polite">
      {list.map((t) => {
        const Icon = t.tone === 'error' ? AlertCircle : CheckCircle2;
        const color = t.tone === 'error' ? 'text-status-danger' : t.tone === 'success' ? 'text-status-success' : 'text-accent';
        return (
          <div key={t.id} className="pointer-events-auto flex animate-toast-in items-start gap-2 rounded-12 border-hair border-line bg-frame px-3 py-2.5 text-label shadow-toast">
            <Icon size={ICON.sm} strokeWidth={ICON.stroke} className={`mt-px shrink-0 ${color}`} />
            <p className="flex-1 break-words">{t.message}</p>
            <button type="button" onClick={() => dismiss(t.id)} className="shrink-0 rounded-4 text-ink-40 hover:text-ink" aria-label="Dismiss">
              <X size={14} strokeWidth={ICON.stroke} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
