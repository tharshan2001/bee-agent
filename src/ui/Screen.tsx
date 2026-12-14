/** Every screen: a back row, scrolling content, and the main action pinned underneath. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { HiOutlineArrowLeft } from 'react-icons/hi2';
import { back as goBack } from '../nav/nav';
import { IoRefresh } from 'react-icons/io5';
import { Link, Spinner } from './controls';

const PULL = 64;

/** A scrolling area that can be pulled down to load again. */
export function Scroller({ children, onRefresh, onScroll, className = '', style, spinnerTop = 0 }: {
  children: ReactNode;
  onRefresh?: () => Promise<unknown>;
  onScroll?: (el: HTMLElement) => void;
  className?: string;
  style?: CSSProperties;
  /** Where the spinner shows, below anything lying over the list. */
  spinnerTop?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const latest = useRef(onRefresh);
  useEffect(() => { latest.current = onRefresh; });

  useEffect(() => {
    const el = ref.current!;
    let from: { x: number; y: number } | null = null;
    let far = 0;
    const start = (e: TouchEvent) => {
      from = latest.current && el.scrollTop <= 0 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    };
    const move = (e: TouchEvent) => {
      if (!from) return;
      const dy = e.touches[0].clientY - from.y;
      if (far === 0 && (dy <= 0 || Math.abs(e.touches[0].clientX - from.x) > dy)) { from = null; return; }
      if (e.cancelable) e.preventDefault();
      far = Math.min(Math.max(0, dy) * 0.45, PULL * 1.5);
      setPull(far);
    };
    const end = async () => {
      const go = from && far >= PULL;
      from = null;
      far = 0;
      setPull(0);
      if (!go) return;
      setBusy(true);
      try { await latest.current?.(); } finally { setBusy(false); }
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, []);

  const shown = busy ? PULL : pull;
  return (
    <>
      {shown > 0 && (
        <div className="pull" style={{ top: spinnerTop + shown - 36, opacity: Math.min(1, shown / PULL) }}>
          <Spinner />
        </div>
      )}
      <div ref={ref} className={`scroll ${className}`} style={style} onScroll={onScroll && ((e) => onScroll(e.currentTarget))}>
        {children}
      </div>
    </>
  );
}

export default function Screen({ children, back, footer, onRefresh, className = '' }: {
  children: ReactNode;
  /** Shows a back arrow with this label. */
  back?: string;
  /** Pinned at the bottom, always in reach. */
  footer?: ReactNode;
  onRefresh?: () => Promise<unknown>;
  className?: string;
}) {
  return (
    <div className={`screen ${className}`}>
      {back !== undefined && (
        <div className="backrow">
          <button className="back" onClick={goBack} aria-label="Back">
            <HiOutlineArrowLeft size={22} /><h1>{back}</h1>
          </button>
        </div>
      )}
      <Scroller onRefresh={onRefresh} className="content">{children}</Scroller>
      {footer && <div className="footer">{footer}</div>}
    </div>
  );
}

/** What a screen shows until its first answer arrives. */
export function Waiting({ back, error, onRetry }: { back?: string; error: string | null; onRetry: () => void }) {
  return (
    <Screen back={back}>
      <div className="waiting">
        {error ? <><p className="muted">{error}</p><Link title="Try again" icon={IoRefresh} onClick={onRetry} /></> : <Spinner />}
      </div>
    </Screen>
  );
}
