'use client';
import { useSyncExternalStore } from 'react';

const KEY = 'ft_ai_consent';
const subs = new Set<() => void>();

/** Stored on this device only. Read by the chat call, so a voice or typed question follows the same choice. */
export const hasAiConsent = () => typeof window !== 'undefined' && localStorage.getItem(KEY) === '1';
export function setAiConsent(on: boolean) {
  if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY);
  subs.forEach((f) => f());
}
export const useAiConsent = () =>
  useSyncExternalStore((f) => { subs.add(f); return () => void subs.delete(f); }, hasAiConsent, () => false);
