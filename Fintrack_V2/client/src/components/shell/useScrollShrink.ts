'use client';
import { useEffect, useRef, useState } from 'react';
import { desktopShrunk } from '../../lib/nav/shrink.ts';

/** Calls `onScroll(y)` once per animation frame while the window scrolls (passive listener). */
function useScrollFrames(onScroll: (y: number) => void, active = true) {
  const cb = useRef(onScroll);
  useEffect(() => { cb.current = onScroll; });
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const run = () => { raf = 0; cb.current(window.scrollY); };
    const onEvent = () => { if (!raf) raf = requestAnimationFrame(run); };
    onEvent(); // pick up the position after a refresh or back navigation
    window.addEventListener('scroll', onEvent, { passive: true });
    return () => { window.removeEventListener('scroll', onEvent); if (raf) cancelAnimationFrame(raf); };
  }, [active]);
}

export function useDesktopShrink(): boolean {
  const [shrunk, setShrunk] = useState(false);
  useScrollFrames((y) => setShrunk((p) => desktopShrunk(p, y)));
  return shrunk;
}
