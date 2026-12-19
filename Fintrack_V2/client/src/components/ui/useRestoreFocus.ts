'use client';
import { useEffect } from 'react';

/** Remember what had focus when a sheet opened and give it back on close; if that element is gone (the fan button), use the + button. */
export function useRestoreFocus(active = true) {
  useEffect(() => {
    if (!active) return;
    const prev = document.activeElement as HTMLElement | null;
    return () => {
      const target = prev?.isConnected ? prev : document.querySelector<HTMLElement>('.ft-dock-add');
      target?.focus?.();
    };
  }, [active]);
}
