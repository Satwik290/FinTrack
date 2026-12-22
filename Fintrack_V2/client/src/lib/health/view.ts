import type { HealthReport, Status } from './types.ts';

export type Tone = 'ok' | 'warn' | 'bad' | 'calm';

const META: Record<Status, { label: string; tone: Tone }> = {
  good: { label: 'On track', tone: 'ok' },
  watch: { label: 'Keep an eye', tone: 'warn' },
  act: { label: 'Needs action', tone: 'bad' },
  nodata: { label: 'Not enough data yet', tone: 'calm' },
};

export const statusMeta = (s: Status) => META[s];

/** "Based on 4 of 6 areas", or null when nothing has data (so no score is shown). */
export const coverageLabel = (r: HealthReport): string | null =>
  r.covered === 0 ? null : `Based on ${r.covered} of ${r.total} areas`;

export const isEmpty = (r: HealthReport): boolean => r.pillars.every((p) => p.status === 'nodata');
