'use client';
import { useEffect, type RefObject } from 'react';

/** Writes the height the on-screen keyboard covers to `--kb` on `ref`, so a bottom sheet can sit above it. */
export function useKeyboardLift(ref: RefObject<HTMLElement | null>, active = true) {
  useEffect(() => {
    const vv = window.visualViewport;
    const el = ref.current;
    if (!active || !vv || !el) return;
    const sync = () => el.style.setProperty('--kb', `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`);
    sync();
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    return () => { vv.removeEventListener('resize', sync); vv.removeEventListener('scroll', sync); };
  }, [ref, active]);
}
