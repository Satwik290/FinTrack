import type { WealthSummary } from '../../hooks/usewealth.ts';
import { hashSeed, mulberry32 } from '../dashboard/seed.ts';
import { formatPct } from '../format.ts';
import { toRows, movers, isCash } from './rows.ts';
import { monthsToClear } from './payoff.ts';
import { lifeCover } from './cover.ts';

export type StoryKind = 'mover' | 'cash' | 'debt' | 'cover' | 'crypto' | 'fallback';
export type Weather = { icon: '☀' | '◐' | '☂' | '≋'; word: 'bright' | 'calm' | 'clearing' | 'unsettled' | 'gusty' };
export interface Story { kind: StoryKind; kicker: string; lead: string; accent: string; paras: string[]; weather: Weather }
export interface Ad { tag: string; title: string; body: string }
export interface Edition { no: number; story: Story; ads: Ad[] }
type Money = (n: number) => string;

const W = {
  bright: { icon: '☀', word: 'bright' }, calm: { icon: '◐', word: 'calm' }, clearing: { icon: '◐', word: 'clearing' },
  unsettled: { icon: '☂', word: 'unsettled' }, gusty: { icon: '≋', word: 'gusty' },
} as const;

const largestLoan = (s: WealthSummary) =>
  [...(s.liabilities ?? [])].sort((a, b) => b.remainingBalanceInCents - a.remainingBalanceInCents)[0];

export function candidates(s: WealthSummary, money: Money): Story[] {
  const rows = toRows(s);
  const out: Story[] = [];
  const top = movers(rows).up[0];
  if (top) {
    out.push({
      kind: 'mover', kicker: 'Markets', lead: `${top.symbol} carries your book,`, accent: `up ${formatPct(top.pct!)} since you bought.`,
      paras: [`Your ${top.name} holding is worth ${money(top.value)}, ${money(top.pnl ?? 0)} above what you paid.`,
        `Across everything you invest in, the gain stands at ${formatPct(s.totalPnlPct ?? 0)}. Prices are checked every few hours, so this is a steady read, not a live one.`],
      weather: s.totalPnlPct > 10 ? W.bright : W.calm,
    });
  }
  const cash = (s.assets ?? []).filter(isCash).reduce((t, a) => t + a.currentValueInCents / 100, 0);
  if (cash > 0) {
    const share = s.totalAssets > 0 ? Math.round((cash / s.totalAssets) * 100) : 100;
    out.push({
      kind: 'cash', kicker: 'Savings', lead: 'Cash cushion holds steady,', accent: `${share}% of what you own.`,
      paras: [`You keep ${money(cash)} in cash and deposits. It does not grow fast, but it is the part of your paper that never panics.`],
      weather: W.calm,
    });
  }
  const loan = largestLoan(s);
  if (loan) {
    const done = loan.totalPrincipalInCents > 0 ? Math.round((1 - loan.remainingBalanceInCents / loan.totalPrincipalInCents) * 100) : 0;
    out.push({
      kind: 'debt', kicker: 'Debt desk', lead: `${loan.loanName} is`, accent: `${done}% repaid.`,
      paras: [`${money(loan.remainingBalanceInCents / 100)} is left to clear on ${loan.loanName}. Every payment moves the finish line a little closer.`],
      weather: W.clearing,
    });
  }
  const life = lifeCover(s);
  if (life && life.gap > 0) {
    out.push({
      kind: 'cover', kicker: 'Cover', lead: 'Your family cover has', accent: `a ${money(life.gap)} gap.`,
      paras: [`Your life policies cover ${money(life.have)}. A cover of about ${money(life.need)} would protect the people who rely on your income.`],
      weather: W.unsettled,
    });
  }
  const coin = rows.find((r) => r.kind === 'crypto');
  if (coin) {
    out.push({
      kind: 'crypto', kicker: 'Crypto', lead: `${coin.symbol} keeps`, accent: 'things lively.',
      paras: [`Your ${coin.name} position is worth ${money(coin.value)}. Coins move faster than the rest of your paper, so read this one with a steady hand.`],
      weather: W.gusty,
    });
  }
  if (!out.length) {
    out.push(rows.length
      ? { kind: 'fallback', kicker: 'Summary', lead: 'Your net worth stands at', accent: `${money(s.netWorth)}.`, paras: [`You own ${money(s.totalAssets)} and owe ${money(s.totalLiabilities)}.`], weather: W.calm }
      : { kind: 'fallback', kicker: 'Welcome', lead: 'Your first edition', accent: 'is waiting.', paras: ['Add a stock, a fund, a home or a loan and tomorrow’s paper will be written about you.'], weather: W.calm });
  }
  return out;
}

function adTemplates(s: WealthSummary, money: Money): Ad[] {
  const rows = toRows(s);
  const ads: Ad[] = [];
  const cash = (s.assets ?? []).filter(isCash).reduce((t, a) => t + a.currentValueInCents / 100, 0);
  if (cash > 0) ads.push({ tag: 'For hire', title: 'Idle cash, willing to work', body: `${money(cash)} seeks a job. References available.` });
  const life = lifeCover(s);
  if (life && life.gap > 0) ads.push({ tag: 'Wanted', title: 'One term life policy', body: `To close a ${money(life.gap)} gap. Must be patient and reliable.` });
  const down = movers(rows).down;
  if (down) ads.push({ tag: 'Lost & found', title: `${down.symbol}, last seen higher`, body: `Down ${formatPct(Math.abs(down.pct!))} since you bought. Reward for its return.` });
  const steady = rows.filter((r) => r.pct !== null && r.pct >= 0 && r.pct <= 3).sort((a, b) => Math.abs(a.pct!) - Math.abs(b.pct!))[0];
  if (steady) ads.push({ tag: 'Notice', title: `${steady.symbol} keeps its calm`, body: `Moved just ${formatPct(Math.abs(steady.pct!))} since you bought. No drama here.` });
  const loan = [...(s.liabilities ?? [])].filter((l) => l.emiInCents).sort((a, b) => b.remainingBalanceInCents - a.remainingBalanceInCents)[0];
  if (loan) {
    const emi = loan.emiInCents! / 100, bal = loan.remainingBalanceInCents / 100;
    const base = monthsToClear(bal, loan.interestRate, emi), fast = monthsToClear(bal, loan.interestRate, emi, emi / 12);
    if (base && fast && base.months > fast.months) ads.push({ tag: 'Free to a good home', title: 'One extra EMI a year', body: `Saves ${base.months - fast.months} months on ${loan.loanName}. Collect any time.` });
  }
  const sip = (s.mfHoldings ?? []).find((m) => m.isSIP && m.sipDay);
  if (sip) ads.push({ tag: 'Seen around town', title: 'A SIP on the move', body: `Spotted on the ${sip.sipDay}th of every month, quietly buying ${sip.schemeName.split(/\s+/).slice(0, 2).join(' ')}.` });
  return ads;
}

function dayOfYear(d: Date) {
  return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);
}

export function buildEdition(s: WealthSummary, opts: { seedKey: string; date: Date; money: Money }): Edition {
  const rand = mulberry32(hashSeed(opts.seedKey));
  const cands = candidates(s, opts.money);
  const weights = cands.map((c) => (c.kind === 'mover' ? 2 : 1));
  let r = rand() * weights.reduce((a, b) => a + b, 0);
  const story = cands.find((_, i) => (r -= weights[i]) < 0) ?? cands[0];
  const pool = adTemplates(s, opts.money);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return { no: dayOfYear(opts.date), story, ads: pool.slice(0, 3) };
}
