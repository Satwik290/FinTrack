'use client';
import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const isApple = () => /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);

/** Shortcut label. The server snapshot is 'Ctrl K', so server HTML and the first client render match. */
export function usePlatformHint(): 'Ctrl K' | '⌘K' {
  return useSyncExternalStore(subscribe, () => (isApple() ? '⌘K' : 'Ctrl K'), () => 'Ctrl K');
}
