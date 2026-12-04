'use client';
// Ported from vallomar/src/components/AnimatedNumber.tsx. Change: motion follows the site's toggle
// (html[data-motion="off"], or vallomar's .reduce-motion class), never prefers-reduced-motion (museum rule).
import { useEffect, useRef, useState } from 'react';

export const motionOff = () =>
  document.documentElement.dataset.motion === 'off' || document.documentElement.classList.contains('reduce-motion');

/** Nombre qui défile doucement quand il change (désactivé si le visiteur coupe les animations). */
export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const [shown, setShown] = useState(value);
  const [bump, setBump] = useState(false);
  const from = useRef(value);

  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value) return;
    // (port: state is set from the animation frame, not synchronously in the effect: app lint rule)
    if (motionOff()) {
      const raf = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(raf);
    }
    const t0 = performance.now();
    const dur = 700;
    let raf = 0;
    let first = true;
    const step = (t: number) => {
      if (first) { first = false; setBump(true); }
      const k = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(start + (value - start) * eased));
      if (k < 1) raf = requestAnimationFrame(step);
      else window.setTimeout(() => setBump(false), 300);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className={`anim-num ${bump ? 'bump' : ''} ${className ?? ''}`}>{shown}</span>;
}
