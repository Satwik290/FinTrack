import type { Profile } from './types.ts';

export const SETTINGS_TABS = ['profile', 'records', 'tax', 'retirement', 'estate', 'appearance', 'notifications', 'security', 'data'] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];

export const parseTabParam = (value: string | null): SettingsTab =>
  (SETTINGS_TABS as readonly string[]).includes(value ?? '') ? (value as SettingsTab) : 'profile';

const FIELDS: [keyof Profile, string][] = [
  ['birthYear', 'Birth year'],
  ['riskProfile', 'Risk profile'],
  ['incomeType', 'Income type'],
  ['dependents', 'Dependents'],
  ['region', 'Region'],
];

export function profileCompleteness(p: Profile | null): { done: number; total: 5; missing: string[] } {
  const missing = FIELDS.filter(([k]) => p == null || p[k] == null || p[k] === '').map(([, label]) => label);
  return { done: 5 - missing.length, total: 5, missing };
}

export const DOC_KINDS: [string, string][] = [
  ['will', 'Will'], ['insurance', 'Insurance papers'], ['tax', 'Tax papers'],
  ['property', 'Property papers'], ['bank', 'Bank papers'], ['investment', 'Investment papers'],
];

/** The API wraps replies as { success, data }; data can legitimately be null. */
export const unwrapBody = (body: unknown): unknown =>
  body && typeof body === 'object' && 'data' in body ? (body as { data: unknown }).data : body;
