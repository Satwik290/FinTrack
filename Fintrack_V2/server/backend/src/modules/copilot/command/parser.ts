import { DEFAULT_CATEGORIES, EXPENSE_WORDS, INCOME_WORDS, lookupCategory } from './categories';

/** Pure rule-based command parser. No I/O, no model. Same input, same output. */

export type Action =
  | { type: 'add_transaction'; currency?: string; data: { amount: number; category: string; type: 'income' | 'expense'; merchant: string; date: string; note?: string } }
  | { type: 'set_budget'; currency?: string; data: { category: string; limit: number; period: 'monthly' | 'yearly' } }
  | { type: 'create_goal'; currency?: string; data: { title: string; target: number; deadline: string } };

export type Missing = 'amount' | 'category' | 'title' | 'deadline' | 'date';
export interface Option { label: string; value: string }
export interface Fill { amount?: number; category?: string; title?: string; deadline?: string; date?: string }
export interface Ctx { now: Date; locale?: string; currency?: string; categories?: string[]; fill?: Fill }

export type ParseResult =
  | { kind: 'action'; action: Action; steps: string[]; reply: string }
  | { kind: 'clarify'; missing: Missing; reply: string; options?: Option[] }
  | { kind: 'none' };

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH_RE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const monthNo = (m: string) => MONTHS.indexOf(m.slice(0, 3));

const CUR: Record<string, string> = { '₹': 'INR', rs: 'INR', inr: 'INR', rupees: 'INR', '$': 'USD', usd: 'USD', dollar: 'USD', dollars: 'USD', '€': 'EUR', eur: 'EUR', euro: 'EUR', euros: 'EUR', '£': 'GBP', gbp: 'GBP', pound: 'GBP', pounds: 'GBP' };
const SYM: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
const UNIT: Record<string, number> = { k: 1e3, thousand: 1e3, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, crore: 1e7, crores: 1e7, cr: 1e7, m: 1e6, mn: 1e6, million: 1e6 };

const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const title = (s: string) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());
const strip = (s: string, re: RegExp) => s.replace(re, ' ');

function normalise(text: string): string {
  return text.toLowerCase().replace(/[“”"']/g, '').replace(/\s+/g, ' ').trim();
}

/* ── date ─────────────────────────────────────────── */
interface DateHit { date?: string; invalid?: boolean; rest: string; found: boolean }

function parseDate(text: string, now: Date): DateHit {
  const day = (offset: number) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset); return iso(d); };
  const simple: [RegExp, () => string][] = [
    [/\bday before yesterday\b/, () => day(2)],
    [/\byesterday\b/, () => day(1)],
    [/\btoday\b/, () => day(0)],
  ];
  for (const [re, f] of simple) if (re.test(text)) return { date: f(), rest: strip(text, re), found: true };

  let m = text.match(new RegExp(`\\blast (${WEEKDAYS.join('|')})\\b`));
  if (m) return { date: day((now.getDay() - WEEKDAYS.indexOf(m[1]) + 7) % 7 || 7), rest: strip(text, new RegExp(m[0])), found: true };

  m = text.match(/\b(\d{1,3}) days? ago\b/);
  if (m) return { date: day(Number(m[1])), rest: strip(text, new RegExp(m[0])), found: true };

  m = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (m) return build(+m[1], +m[2] - 1, +m[3], text.replace(m[0], ' '));

  m = text.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH_RE}\\b(?:\\s+(\\d{4}))?`));
  if (m) return build(m[3] ? +m[3] : now.getFullYear(), monthNo(m[2]), +m[1], text.replace(m[0], ' '));

  m = text.match(new RegExp(`\\b${MONTH_RE}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?!\\d)(?:,?\\s+(\\d{4}))?`));
  if (m) return build(m[3] ? +m[3] : now.getFullYear(), monthNo(m[1]), +m[2], text.replace(m[0], ' '));

  return { rest: text, found: false };
}

function build(y: number, mo: number, d: number, rest: string): DateHit {
  const dt = new Date(y, mo, d);
  if (dt.getMonth() !== mo || dt.getDate() !== d) return { invalid: true, rest, found: true };
  return { date: iso(dt), rest, found: true };
}

/* ── amount ───────────────────────────────────────── */
interface AmountHit { amount?: number; currency?: string; rest: string }

const SYMS = '₹|rs\\.?|inr|\\$|usd|€|eur|£|gbp';
const AMOUNT_RE = new RegExp(`(?:(${SYMS})\\s*)?(\\d[\\d,]*(?:\\.\\d+)?)\\s*(?:(thousand|lakhs?|lacs?|crores?|million|mn|cr|k|m)(?![a-z]))?\\s*(?:(${SYMS}|rupees|dollars?|euros?|pounds?)(?![a-z]))?`);

export function parseAmount(text: string): AmountHit {
  const m = text.match(AMOUNT_RE);
  if (!m) return { rest: text };
  const n = Number(m[2].replace(/,/g, '')) * (m[3] ? UNIT[m[3]] : 1);
  const cur = (m[1] ?? m[4])?.replace('.', '');
  const rest = text.replace(m[0], ' ');
  if (!Number.isFinite(n) || n <= 0 || n > 1e10) return { rest };
  return { amount: Math.round(n * 100) / 100, currency: cur ? CUR[cur] : undefined, rest };
}

/* ── goal deadline ────────────────────────────────── */
interface DeadlineHit { deadline?: string; past?: boolean; rest: string }

function parseDeadline(text: string, now: Date): DeadlineHit {
  const out = (y: number, mo: number, d: number, rest: string): DeadlineHit => {
    const dt = new Date(y, mo, d);
    return { deadline: `${iso(dt)}T00:00:00.000Z`, past: dt <= now, rest };
  };
  let m = text.match(new RegExp(`\\b(?:by|before|until|till|in)\\s+${MONTH_RE}\\s+(\\d{4})\\b`));
  if (m) return out(+m[2], monthNo(m[1]) + 1, 0, text.replace(m[0], ' '));
  m = text.match(/\b(?:by|before|until|till|in)\s+(\d{4})\b/);
  if (m) return out(+m[1], 12, 0, text.replace(m[0], ' '));
  m = text.match(/\bin\s+(\d{1,2})\s+(month|year)s?\b/);
  if (m) {
    const n = +m[1];
    const dt = m[2] === 'month' ? new Date(now.getFullYear(), now.getMonth() + n, now.getDate()) : new Date(now.getFullYear() + n, now.getMonth(), now.getDate());
    return out(dt.getFullYear(), dt.getMonth(), dt.getDate(), text.replace(m[0], ' '));
  }
  return { rest: text };
}

/* ── helpers ──────────────────────────────────────── */
const FILLER = new Set('hey hi hello ok okay copilot please pls can could would you me my the a an of to for on at from via using with by in is it that add set make create new record log i want need aim called named and also'.split(' '));
const VERBS = new Set('spent spend paid pay bought buy ordered order debited got get received earned earn credited salary'.split(' '));

const words = (s: string) => s.replace(/[^\p{L}\p{N}\s&-]/gu, ' ').split(/\s+/).filter(Boolean);
const meaningful = (s: string, extra: Set<string> = new Set()) => words(s).filter((w) => !FILLER.has(w) && !extra.has(w));

function fmt(n: number, cur: string | undefined, ctx: Ctx): string {
  const num = n.toLocaleString(ctx.locale ?? 'en-US', { maximumFractionDigits: 2 });
  return cur ? (SYM[cur] ? `${SYM[cur]}${num}` : `${cur} ${num}`) : num;
}

function ownCategory(name: string, ctx: Ctx): string {
  return ctx.categories?.find((c) => c.toLowerCase() === name.toLowerCase()) ?? name;
}

function categoryOptions(ctx: Ctx): Option[] {
  return (ctx.categories?.length ? ctx.categories : DEFAULT_CATEGORIES).slice(0, 6).map((c) => ({ label: c, value: c }));
}

function deadlineOptions(now: Date): Option[] {
  return [['In 6 months', 0, 6], ['In 1 year', 1, 0], ['In 3 years', 3, 0], ['In 5 years', 5, 0]].map(([label, y, mo]) => {
    const d = new Date(now.getFullYear() + (y as number), now.getMonth() + (mo as number), now.getDate());
    return { label: label as string, value: `${iso(d)}T00:00:00.000Z` };
  });
}

/* ── entry point ──────────────────────────────────── */
export function parseCommand(input: string, ctx: Ctx): ParseResult {
  const text = normalise(input);
  if (!text) return { kind: 'none' };
  // "How much did I spend?" asks about money already recorded; it is not a new payment.
  if (/^(how|what|where|which|when|why)\b/.test(text) && !/\d/.test(text)) return { kind: 'none' };

  const actual = /\b(spent|paid|bought|ordered|debited|credited|received|earned)\b/.test(text);
  const wantsBudget = !actual && /\b(budget|limit)\b/.test(text);
  const wantsGoal = !actual && (/\bgoal\b/.test(text) || /\bsav(?:e|ing)\b.*\bfor\b/.test(text) || /\btarget\b/.test(text));
  const income = /\b(got|received|earned|salary|credited)\b/.test(text);
  const expense = /\b(spent|spend|paid|pay|bought|ordered|debited)\b/.test(text);

  if (wantsBudget) return budget(text, ctx);
  if (wantsGoal) return goal(text, ctx);
  if (income || expense) return transaction(text, income && !expense ? 'income' : 'expense', ctx);
  return { kind: 'none' };
}

function transaction(text: string, type: 'income' | 'expense', ctx: Ctx): ParseResult {
  const d = parseDate(text, ctx.now);
  const a = parseAmount(d.rest);
  const amount = ctx.fill?.amount ?? a.amount;
  const currency = a.currency ?? ctx.currency;
  const date = ctx.fill?.date ?? d.date ?? iso(ctx.now);

  if (d.invalid || date > iso(ctx.now)) {
    return { kind: 'clarify', missing: 'date', reply: 'That date is in the future or not a real day. Which date did this happen?' };
  }

  const table = type === 'income' ? INCOME_WORDS : EXPENSE_WORDS;
  const canonical = lookupCategory(a.rest, table);
  const merchantWords = meaningful(a.rest, VERBS_EXCEPT_SALARY);
  const merchant = merchantWords.length ? title(merchantWords.join(' ')) : '';
  let category = ctx.fill?.category ?? (canonical ? ownCategory(canonical, ctx) : type === 'income' ? 'Income' : undefined);

  if (amount === undefined) {
    return { kind: 'clarify', missing: 'amount', reply: "I couldn't find an amount. How much was it?" };
  }
  if (!category) {
    return { kind: 'clarify', missing: 'category', reply: `Which category fits ${merchant || 'this'}?`, options: categoryOptions(ctx) };
  }
  category = ownCategory(category, ctx);

  const steps = [`Read amount ${fmt(amount, currency, ctx)}`];
  if (merchant) steps.push(`Matched ${merchant} → ${category}`);
  else steps.push(`Category: ${category}`);
  steps.push(`Date: ${date === iso(ctx.now) ? 'today' : date}`);
  return {
    kind: 'action',
    action: { type: 'add_transaction', currency, data: { amount, category, type, merchant: merchant || category, date } },
    steps,
    reply: `${type === 'income' ? 'Income' : 'Expense'} of ${fmt(amount, currency, ctx)}, ${category}${merchant ? ` (${merchant})` : ''}. Save it?`,
  };
}
// "salary" is both an intent word and the merchant/category for income, so keep it in the merchant text.
const VERBS_EXCEPT_SALARY = new Set([...VERBS].filter((v) => v !== 'salary'));

function budget(text: string, ctx: Ctx): ParseResult {
  const a = parseAmount(text);
  const amount = ctx.fill?.amount ?? a.amount;
  const currency = a.currency ?? ctx.currency;
  const period: 'monthly' | 'yearly' = /\b(yearly|annual|annually|per year|a year)\b/.test(text) ? 'yearly' : 'monthly';
  const noise = new Set(['budget', 'limit', 'monthly', 'yearly', 'annual', 'annually', 'per', 'month', 'year', 'a', 'change', 'update', 'put', 'cap', 'spending']);
  const catWords = meaningful(a.rest, noise);
  const name = ctx.fill?.category ?? (catWords.length ? title(catWords.join(' ')) : undefined);

  if (amount === undefined) return { kind: 'clarify', missing: 'amount', reply: 'What should the budget limit be?' };
  if (!name) return { kind: 'clarify', missing: 'category', reply: 'Which category is this budget for?', options: categoryOptions(ctx) };
  const category = ownCategory(lookupCategory(name.toLowerCase(), EXPENSE_WORDS) ?? name, ctx);
  return {
    kind: 'action',
    action: { type: 'set_budget', currency, data: { category, limit: amount, period } },
    steps: [`Read limit ${fmt(amount, currency, ctx)}`, `Category: ${category}`, `Period: ${period}`],
    reply: `${title(period)} ${category} budget of ${fmt(amount, currency, ctx)}. Save it?`,
  };
}

function goal(text: string, ctx: Ctx): ParseResult {
  const dl = parseDeadline(text, ctx.now);
  const a = parseAmount(dl.rest);
  const amount = ctx.fill?.amount ?? a.amount;
  const currency = a.currency ?? ctx.currency;
  const noise = new Set(['save', 'saving', 'saved', 'goal', 'target', 'by', 'before', 'until', 'till']);
  const tw = meaningful(a.rest, noise);
  const name = ctx.fill?.title ?? (tw.length ? title(tw.join(' ')) : undefined);
  const deadline = ctx.fill?.deadline ? toDeadline(ctx.fill.deadline) : dl.deadline;
  const past = ctx.fill?.deadline ? (deadline ? new Date(deadline) <= ctx.now : true) : dl.past;

  if (amount === undefined) return { kind: 'clarify', missing: 'amount', reply: 'How much do you want to save?' };
  if (!name) return { kind: 'clarify', missing: 'title', reply: 'What is this goal for?' };
  if (!deadline || past) {
    return { kind: 'clarify', missing: 'deadline', reply: past ? 'That deadline has already passed. When do you want to reach it?' : 'By when do you want to reach it?', options: deadlineOptions(ctx.now) };
  }
  return {
    kind: 'action',
    action: { type: 'create_goal', currency, data: { title: name, target: amount, deadline } },
    steps: [`Read target ${fmt(amount, currency, ctx)}`, `Goal: ${name}`, `Deadline: ${deadline.slice(0, 10)}`],
    reply: `Goal "${name}", ${fmt(amount, currency, ctx)} by ${deadline.slice(0, 10)}. Save it?`,
  };
}

function toDeadline(v: string): string | undefined {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : `${v.slice(0, 10)}T00:00:00.000Z`;
}
