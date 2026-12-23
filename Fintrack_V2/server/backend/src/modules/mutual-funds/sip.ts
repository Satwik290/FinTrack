import { localIso } from '../../common/dates';

/** Instalment dates from the start date up to today. */
export function sipDates(start: string, day: number, now = new Date()): string[] {
  const [y, m] = start.split('-').map(Number);
  const dates: string[] = [];
  for (let i = 0; ; i++) {
    const d = localIso(new Date(y, m - 1 + i, day));
    if (d > localIso(now)) return dates;
    if (d >= start) dates.push(d);
  }
}

/** Units bought: each instalment at the first NAV on or after its date. History is oldest first, DD-MM-YYYY. */
export function sipUnits(dates: string[], amount: number, history: { date: string; nav: number }[]): number | null {
  const navs = history.map((h) => ({ date: h.date.split('-').reverse().join('-'), nav: h.nav }));
  if (!navs.length || !dates.length || dates[0] < navs[0].date) return null;
  return dates.reduce((units, d) => units + amount / (navs.find((n) => n.date >= d) ?? navs[navs.length - 1]).nav, 0);
}
