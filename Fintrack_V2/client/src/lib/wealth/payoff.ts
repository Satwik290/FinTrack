import type { Liability } from '../../hooks/usewealth.ts';

export function monthsToClear(balance: number, annualRatePct: number, emi: number, extra = 0): { months: number; interest: number } | null {
  const r = annualRatePct / 1200;
  const pay = emi + extra;
  let interest = 0;
  let months = 0;
  while (balance > 0.005) {
    if (months === 600) return null;
    const i = balance * r;
    if (pay <= i) return null;
    interest += i;
    balance += i - pay;
    months++;
  }
  return { months, interest };
}

export function addMonths(from: Date, n: number): Date {
  const d = new Date(from);
  d.setMonth(d.getMonth() + n);
  return d;
}

/** Slider steps: 0 up to 50% of the EMI, in nice multiples, at most 11 values. */
export function extraSteps(emi: number): number[] {
  const unit = emi >= 10000 ? 1000 : emi >= 1000 ? 100 : 10;
  const count = Math.floor(emi / 2 / unit);
  const stride = Math.max(1, Math.ceil(count / 10));
  const out = [0];
  for (let k = stride; k <= count; k += stride) out.push(k * unit);
  return out;
}

export function loanView(l: Liability, today: Date) {
  const principal = l.totalPrincipalInCents / 100;
  const balance = l.remainingBalanceInCents / 100;
  const emi = l.emiInCents ? l.emiInCents / 100 : null;
  const base = emi ? monthsToClear(balance, l.interestRate, emi) : null;
  const done = principal > 0 ? Math.round((1 - balance / principal) * 1e4) / 1e4 : 0;
  return { done, balance, principal, emi, base, freeOn: base ? addMonths(today, base.months) : null };
}
