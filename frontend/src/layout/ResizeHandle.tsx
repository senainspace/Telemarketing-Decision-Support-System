import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

/**
 * Invisible 6px drag area on the edge of a column. A thin line appears on hover / drag,
 * the cursor is col-resize, double-click resets the width, arrow keys resize by 16px.
 *
 * edge = 'left'  → handle on the left edge (right panel): dragging left makes the column wider.
 * edge = 'right' → handle on the right edge (left menu): dragging right makes the column wider.
 */
export default function ResizeHandle({
  edge,
  width,
  min,
  max,
  onResize,
  onReset,
  onDragChange,
  label,
}: {
  edge: 'left' | 'right';
  width: number;
  min: number;
  max: number;
  onResize: (px: number) => void;
  onReset: () => void;
  onDragChange?: (dragging: boolean) => void;
  label: string;
}) {
  const start = useRef<{ x: number; width: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const sign = edge === 'left' ? -1 : 1;

  const setDrag = (d: boolean) => {
    setDragging(d);
    onDragChange?.(d);
    // keep the resize cursor and stop text selection while dragging anywhere on the page
    document.body.style.cursor = d ? 'col-resize' : '';
    document.body.style.userSelect = d ? 'none' : '';
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, width };
    setDrag(true);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    onResize(start.current.width + sign * (e.clientX - start.current.x));
  };
  const stop = (e: PointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    start.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setDrag(false);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 48 : 16;
    if (e.key === 'ArrowLeft') onResize(width - sign * step);
    else if (e.key === 'ArrowRight') onResize(width + sign * step);
    else if (e.key === 'Home') onResize(min);
    else if (e.key === 'End') onResize(max);
    else if (e.key === 'Enter') onReset();
    else return;
    e.preventDefault();
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      title={label}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stop}
      onPointerCancel={stop}
      onDoubleClick={onReset}
      onKeyDown={onKeyDown}
      className={`group absolute inset-y-0 z-20 w-1.5 cursor-col-resize touch-none outline-none ${edge === 'left' ? '-left-[3px]' : '-right-[3px]'}`}
    >
      <span
        aria-hidden
        className={`absolute inset-y-0 left-1/2 w-px -translate-x-1/2 transition-colors ${
          dragging ? 'bg-accent' : 'bg-transparent group-hover:bg-ink-20 group-focus-visible:bg-accent'
        }`}
      />
    </div>
  );
}
