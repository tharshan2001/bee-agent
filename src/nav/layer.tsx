/** One screen on the stack: slides in from the right, leaves the same way, and can be swiped away. */
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { isIOS, isStandalone, reducedMotion } from '../lib/util';
import { DURATION, EASE, LayerContext, slides } from './context';
import { back, drop, gesture, type Entry } from './nav';

gesture.animatesItself = isIOS && !isStandalone();

export default function Layer({ entry, under, children }: { entry: Entry; under: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const slide = slides(entry);
  const leaving = !!entry.leaving;
  const done = () => drop(entry.key);

  useLayoutEffect(() => {
    if (!slide || !entry.animate || reducedMotion()) return;
    ref.current?.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: DURATION, easing: EASE });
  }, [slide, entry.animate]);

  useLayoutEffect(() => {
    if (!leaving || !slide) return;
    const el = ref.current!;
    const out = el.animate(
      [{ transform: el.style.transform || 'none' }, { transform: 'translateX(100%)' }],
      { duration: reducedMotion() ? 0 : DURATION - 40, easing: EASE, fill: 'forwards' },
    );
    out.onfinish = () => drop(entry.key);
    return () => out.cancel();
  }, [leaving, slide, entry.key]);

  // Installed to the home screen there is no browser gesture, so the screen follows the finger itself.
  const drag = useRef<{ x: number; y: number; t: number; on: boolean } | null>(null);
  const own = slide && isStandalone();

  return (
    <div ref={ref} className={`layer${slide ? ' slide' : ''}${under ? ' under' : ''}`} inert={under || leaving}
      onTouchStart={!own ? undefined : (e) => {
        const t = e.touches[0];
        drag.current = t.clientX - ref.current!.getBoundingClientRect().left < 28
          ? { x: t.clientX, y: t.clientY, t: e.timeStamp, on: false } : null;
      }}
      onTouchMove={!own ? undefined : (e) => {
        const from = drag.current;
        if (!from) return;
        const dx = e.touches[0].clientX - from.x;
        if (!from.on && Math.abs(e.touches[0].clientY - from.y) > Math.abs(dx)) { drag.current = null; return; }
        from.on ||= dx > 8;
        if (from.on) ref.current!.style.transform = `translateX(${Math.max(0, dx)}px)`;
      }}
      onTouchEnd={!own ? undefined : (e) => {
        const from = drag.current;
        drag.current = null;
        if (!from?.on) return;
        const el = ref.current!;
        const dx = e.changedTouches[0].clientX - from.x;
        if (dx > el.clientWidth * 0.35 || (dx > 40 && dx / (e.timeStamp - from.t) > 0.5)) back();
        else {
          el.animate([{ transform: el.style.transform }, { transform: 'none' }], { duration: 200, easing: EASE });
          el.style.transform = '';
        }
      }}>
      <LayerContext.Provider value={{ leaving, animate: entry.animate, done }}>{children}</LayerContext.Provider>
    </div>
  );
}
