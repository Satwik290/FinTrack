import type { Liability, WealthSummary } from '../../hooks/usewealth.ts';

/** `amount` is null for a loan or card with a due date but no monthly amount set. */
export interface DueItem { id: string; kind: 'emi' | 'sip' | 'premium'; name: string; date: Date; amount: number | null; overdue: boolean }

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
/** Calendar date of 'YYYY-MM-DD…', kept the same in every time zone. */
export const parseDay = (s: string): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
};

/** The first time this day of the month comes round on or after `from`; day 31 uses a short month's last day. */
function nextMonthly(day: number, from: Date): Date | null {
  if (!Number.isInteger(day) || day < 1 || day > 31) return null;
  const at = (add: number) => {
    const last = new Date(from.getFullYear(), from.getMonth() + add + 1, 0).getDate();
    return new Date(from.getFullYear(), from.getMonth() + add, Math.min(day, last));
  };
  return at(0) >= from ? at(0) : at(1);
}

const later = (a: Date, b: Date | null) => (b && b > a ? b : a);

/** When a loan or card is next due, or null if it has no usable date or nothing left to pay. */
export function loanDue(l: Liability, today: Date): Date | null {
  if (!l.dueDate || l.remainingBalanceInCents <= 0) return null;
  const full = parseDay(l.dueDate);
  return nextMonthly(full ? full.getDate() : Number(l.dueDate), later(midnight(today), full));
}

/** EMIs, SIPs and premiums due in the next `days` days, oldest first. Unpaid premiums stay until marked paid. */
export function comingUp(s: WealthSummary, today: Date, days = 30): { items: DueItem[]; total: number; nextPremium: DueItem | null } {
  const from = midnight(today);
  const until = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  const all: DueItem[] = [];
  const add = (id: string, kind: DueItem['kind'], name: string, date: Date | null, amount: number | null) => {
    if (date && amount !== 0) all.push({ id, kind, name, date, amount, overdue: date < from });
  };
  for (const l of s.liabilities ?? []) add(l.id, 'emi', l.loanName, loanDue(l, today), l.emiInCents ? l.emiInCents / 100 : null);
  for (const h of s.mfHoldings ?? []) {
    if (!h.isSIP || !h.sipDay) continue;
    add(h.id, 'sip', h.schemeName, nextMonthly(h.sipDay, later(from, h.sipStartDate ? parseDay(h.sipStartDate) : null)), h.sipAmount ?? 0);
  }
  const premiums = all.length;
  for (const p of s.insurancePolicies ?? []) if (p.isActive) add(p.id, 'premium', p.policyName, parseDay(p.nextDueDate), p.premiumAmount);
  const nextPremium = all.slice(premiums).sort((a, b) => +a.date - +b.date)[0] ?? null;
  const items = all.filter((i) => i.date <= until).sort((a, b) => +a.date - +b.date);
  return { items, total: items.reduce((t, i) => t + (i.amount ?? 0), 0), nextPremium };
}
