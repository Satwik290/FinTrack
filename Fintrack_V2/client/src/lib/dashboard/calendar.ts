import { localDate, type Txn } from './period.ts';

export interface DayCell {
  day: number;
  spend: number;
  weekend: boolean;
  today: boolean;
  future: boolean;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function dailySpend(txns: Txn[], today: Date): number[] {
  const y = today.getFullYear();
  const m = today.getMonth();
  const days = new Date(y, m + 1, 0).getDate();
  const spend = new Array<number>(days + 1).fill(0);
  for (const t of txns) {
    if (t.type !== 'expense') continue;
    const d = localDate(t.date);
    if (d.getFullYear() === y && d.getMonth() === m) spend[d.getDate()] += t.amount;
  }
  return spend;
}

/** Current month, Monday-first, with leading nulls for the days before the 1st. */
export function monthCalendar(txns: Txn[], today: Date): (DayCell | null)[] {
  const y = today.getFullYear();
  const m = today.getMonth();
  const spend = dailySpend(txns, today);
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const cells: (DayCell | null)[] = new Array(lead).fill(null);
  for (let day = 1; day < spend.length; day++) {
    const dow = new Date(y, m, day).getDay();
    cells.push({
      day,
      spend: spend[day],
      weekend: dow === 0 || dow === 6,
      today: day === today.getDate(),
      future: day > today.getDate(),
    });
  }
  return cells;
}

export function dotSize(spend: number, maxSpend: number): number {
  if (maxSpend <= 0 || spend <= 0) return 3;
  return 3 + 15 * Math.sqrt(spend / maxSpend);
}

/** One plain-language pattern from this month's spending days, or null with under 7 days of spend. */
export function weekendPattern(txns: Txn[], today: Date): string | null {
  const y = today.getFullYear();
  const m = today.getMonth();
  const spend = dailySpend(txns, today);
  const days: { dow: number; amount: number }[] = [];
  for (let day = 1; day <= today.getDate(); day++) {
    if (spend[day] > 0) days.push({ dow: new Date(y, m, day).getDay(), amount: spend[day] });
  }
  if (days.length < 7) return null;

  const avg = (xs: number[]) => (xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : 0);
  const we = avg(days.filter((d) => d.dow === 0 || d.dow === 6).map((d) => d.amount));
  const wd = avg(days.filter((d) => d.dow !== 0 && d.dow !== 6).map((d) => d.amount));
  if (we > 0 && wd > 0) {
    const ratio = we / wd;
    if (ratio >= 1.3) return `Weekends cost you ${ratio.toFixed(1)}× weekdays.`;
    if (ratio <= 0.77) return `Weekdays cost you ${(1 / ratio).toFixed(1)}× weekends.`;
  }
  const totals = new Array<number>(7).fill(0);
  for (const d of days) totals[d.dow] += d.amount;
  return `${WEEKDAYS[totals.indexOf(Math.max(...totals))]}s are your biggest spending day.`;
}
