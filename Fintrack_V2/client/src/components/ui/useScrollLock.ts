'use client';
import { useEffect } from 'react';
import { createScrollLock } from '@/lib/nav/scrollLock';

let prev = { overflow: '', overscroll: '' };
const shared = createScrollLock((locked) => {
  const el = document.documentElement;
  if (locked) {
    prev = { overflow: el.style.overflow, overscroll: el.style.overscrollBehavior };
    el.style.overflow = 'hidden';
    el.style.overscrollBehavior = 'contain';
  } else {
    el.style.overflow = prev.overflow;
    el.style.overscrollBehavior = prev.overscroll;
  }
});

/** Keeps the page behind a sheet from scrolling while `active`. Safe with several sheets: counted. */
export function useScrollLock(active = true) {
  useEffect(() => (active ? shared.lock() : undefined), [active]);
}
