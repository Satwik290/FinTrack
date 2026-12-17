import { mulberry32 } from './seed.ts';

export type Mood = 'neutral' | 'calm' | 'warm' | 'hot';
export type DayPart = 'dawn' | 'day' | 'dusk' | 'night';

/** x, y in % of the hero box; size in px. */
export interface Blob {
  color: string;
  x: number;
  y: number;
  size: number;
  opacity: number;
}

const PALETTES: Record<Mood, [string, string, string]> = {
  calm: ['#3A5BFF', '#12C2A4', '#FF8A4C'],
  warm: ['#3A5BFF', '#FF8A4C', '#12C2A4'],
  hot: ['#FF8A4C', '#FF5D73', '#3A5BFF'],
  neutral: ['#3A5BFF', '#12C2A4', '#7FA7FF'],
};

const PART_OPACITY: Record<DayPart, number> = { dawn: 0.75, day: 0.85, dusk: 0.8, night: 0.6 };
const BASE_OPACITY = [1, 0.75, 0.7];

export function moodFor(budgetUsedPct: number | null): Mood {
  if (budgetUsedPct === null) return 'neutral';
  if (budgetUsedPct < 80) return 'calm';
  if (budgetUsedPct <= 100) return 'warm';
  return 'hot';
}

export function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour <= 10) return 'dawn';
  if (hour >= 11 && hour <= 16) return 'day';
  if (hour >= 17 && hour <= 20) return 'dusk';
  return 'night';
}

export function skyBlobs(mood: Mood, part: DayPart, seed: number): Blob[] {
  const rnd = mulberry32(seed);
  return PALETTES[mood].map((color, i) => ({
    color,
    x: Math.round(rnd() * 80),
    y: Math.round(-40 + rnd() * 60),
    size: Math.round(220 + rnd() * 100),
    opacity: +(BASE_OPACITY[i] * PART_OPACITY[part]).toFixed(3),
  }));
}

export function weatherLine(i: {
  budgetUsedPct: number | null;
  daysLeft: number;
  netWorthDeltaPct: number | null;
}): string {
  const used = i.budgetUsedPct;
  if (used !== null) {
    if (used < 80) return `Clear skies. You're ${Math.round(100 - used)}% under budget with ${i.daysLeft} days to go.`;
    if (used <= 100) return `Clouds gathering. ${Math.round(used)}% of budget used, ${i.daysLeft} days to go.`;
    return `Storm warning. You're ${Math.round(used - 100)}% over budget.`;
  }
  const d = i.netWorthDeltaPct;
  if (d === null) return 'Your sky fills in as you add transactions.';
  if (d >= 0) return `Fair weather. Net worth is up ${d.toFixed(1)}% this period.`;
  return `Cloudy. Net worth is down ${Math.abs(d).toFixed(1)}% this period.`;
}
