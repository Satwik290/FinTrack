/** key = 'YYYY-MM' */
export interface MonthAgg {
  key: string;
  income: number;
  byCategory: Record<string, number>;
}

export interface RidgeEvent {
  key: string;
  label: string;
}

/** Up to two real events worth annotating on the ridges. Never invented. */
export function detectEvents(months: MonthAgg[]): RidgeEvent[] {
  const out: RidgeEvent[] = [];

  let bestRise = 0;
  let riseKey: string | null = null;
  for (let i = 1; i < months.length; i++) {
    const prev = months[i - 1].income;
    const rise = months[i].income - prev;
    if (prev > 0 && rise >= prev * 0.1 && rise > bestRise) {
      bestRise = rise;
      riseKey = months[i].key;
    }
  }
  if (riseKey) out.push({ key: riseKey, label: 'Income jump' });

  let bestExcess = 0;
  let spike: RidgeEvent | null = null;
  months.forEach((m, i) => {
    if (m.key === riseKey) return;
    for (const [cat, amount] of Object.entries(m.byCategory)) {
      const others = months.filter((_, j) => j !== i).map((o) => o.byCategory[cat] ?? 0);
      if (!others.length) continue;
      const mean = others.reduce((s, v) => s + v, 0) / others.length;
      if (mean > 0 && amount >= mean * 1.5 && amount - mean > bestExcess) {
        bestExcess = amount - mean;
        spike = { key: m.key, label: `${cat} spike` };
      }
    }
  });
  if (spike) out.push(spike);

  return out;
}
