import type { Facts } from '../../health/health.types';
import type { TaxRules } from '../../health/rules/tax/types';
import { regimeTax, taxableFor } from '../../health/maths/regime';
import { EXPENSE_WORDS, lookupCategory } from './categories';
import { iso, title, type ParseResult } from './parser';
import { money, type Answer, type Retake } from './advisor';

/** Reads text that the user's own device already pulled out of a photo. Pure, no model.
 *  Anything it cannot read with confidence becomes a retake, never a guess. */
const RETAKE = 'I could not read this reliably. Try a clearer, straight-on photo, or add it by hand.';
const retake = (): Retake => ({ kind: 'retake', reply: RETAKE });
const num = (s: string) => Number(s.replace(/,/g, ''));
const AMT = '(\\d[\\d,]*(?:\\.\\d{1,2})?)';
const lastNumber = (line: string): number | null => {
  const m = [...line.matchAll(new RegExp(AMT, 'g'))].map((x) => num(x[1])).filter((n) => Number.isFinite(n));
  return m.length ? m[m.length - 1] : null;
};

export function billAction(raw: string, now: Date, currency: string, pick?: string): ParseResult | Retake {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const low = lines.map((l) => l.toLowerCase());

  // Total: a labelled line wins; otherwise refuse (the biggest number on a bill is often a phone number).
  const totalIdx = low.map((l, i) => ({ l, i })).filter(({ l }) => /(grand\s*total|total\s*(amount|payable|due)?|amount\s*(due|payable|paid)|net\s*(amount|payable))/.test(l) && !/sub\s*total|total\s*(gst|tax)/.test(l) && lastNumber(l) != null).map(({ i }) => i).pop() ?? -1;
  if (totalIdx < 0) return retake();
  const total = lastNumber(low[totalIdx])!;
  if (!(total > 0) || total > 1e8) return retake();

  const gst = low.filter((l) => /\b(cgst|sgst|igst|gst|vat)\b/.test(l) && !/gstin|gst\s*no/.test(l)).map(lastNumber).filter((n): n is number => n != null && n < total);
  const gstTotal = Math.round(gst.reduce((s, n) => s + n, 0) * 100) / 100;

  const merchantLine = lines.find((l) => /[a-z]{3}/i.test(l) && !/(invoice|bill|receipt|tax|gstin|date|tel|phone|www|http)/i.test(l));
  const merchant = merchantLine ? title(merchantLine.toLowerCase().replace(/[^\p{L}\p{N}\s&'-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 40)) : '';
  if (!merchant) return retake();

  const date = billDate(raw, now) ?? iso(now);
  const category = pick ?? lookupCategory(raw.toLowerCase(), EXPENSE_WORDS) ?? lookupCategory(merchant.toLowerCase(), EXPENSE_WORDS);
  if (!category) {
    return { kind: 'clarify', missing: 'category', reply: `Which category fits ${merchant}?`, options: ['Food', 'Transport', 'Shopping', 'Entertainment', 'Healthcare', 'Utilities', 'Other'].map((c) => ({ label: c, value: c })) };
  }
  const steps = ['Read the text on this device', `Total ${money(total, currency)}${gstTotal ? `, GST ${money(gstTotal, currency)}` : ''} found`, `Merchant: ${merchant}, category: ${category}`];
  return {
    kind: 'action', steps,
    action: { type: 'add_transaction', currency, data: { amount: total, category, type: 'expense', merchant, date, ...(gstTotal ? { note: `GST ${gstTotal}` } : {}) } },
    reply: `Expense of ${money(total, currency)} at ${merchant}. Save it?`,
  };
}

function billDate(raw: string, now: Date): string | null {
  const m = raw.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})\b/);
  if (!m) return null;
  const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
  const d = new Date(y, +m[2] - 1, +m[1]);
  if (d.getMonth() !== +m[2] - 1 || d > now) return null;
  return iso(d);
}

/** Form 16 / salary slip text: compare against the new regime and show the refund or the balance. */
export function taxDocAnswer(raw: string, rules: TaxRules | null, gate: string, now: Date, currency: string): Answer | Retake {
  const t = raw.toLowerCase();
  const gross = t.match(new RegExp(`gross\\s*(?:total\\s*)?(?:salary|income)[^\\d]{0,40}${AMT}`));
  const tds = t.match(new RegExp(`(?:total\\s*)?(?:tax\\s*deducted|tds)[^\\d]{0,40}${AMT}`));
  if (!gross || !tds) return retake();
  const g = num(gross[1]), paid = num(tds[1]);
  if (!(g > 0) || paid < 0 || paid > g) return retake();
  if (!rules) return { kind: 'answer', advisor: 'ca', steps: ['Read the text on this device', `Gross ${money(g, currency)}, TDS ${money(paid, currency)}`], card: { tag: 'Tax check', big: 'Not yet', sub: gate, rows: [{ k: 'Gross salary read', v: money(g, currency) }, { k: 'TDS read', v: money(paid, currency) }], note: 'The tax comparison will appear once the rules table is reviewed.' } };
  const tax = regimeTax(rules.regimes.new, taxableFor('new', rules, g)).total;
  const diff = paid - tax;
  return {
    kind: 'answer', advisor: 'ca',
    steps: ['Read the text on this device', `Gross salary ${money(g, currency)}, TDS ${money(paid, currency)}`, 'Compared with tax on the new regime'],
    card: {
      tag: 'Tax check', big: diff >= 0 ? `Refund ${money(diff, currency)}` : `Pay ${money(-diff, currency)}`, sub: `If you file under the new regime for FY ${rules.fy}`,
      rows: [{ k: 'Tax on the new regime', v: money(tax, currency) }, { k: 'TDS already paid', v: money(paid, currency) }, { k: diff >= 0 ? 'Refund when you file' : 'Balance to pay', v: money(Math.abs(diff), currency) }],
      note: 'Check these figures against your Form 26AS before filing. Confirm with your CA.',
    },
  };
}

/** Broker screenshot text: lines of "<name> ... <value>". Shows what was read; nothing is imported. */
export function holdingsAnswer(raw: string, currency: string): Answer | Retake {
  const rows = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).flatMap((l) => {
    const name = l.match(/^([A-Za-z][A-Za-z0-9 &.'-]{2,48}?)\s+(?=[\d₹$€£])/);
    const nums = [...l.matchAll(new RegExp(AMT, 'g'))].map((x) => num(x[1]));
    return name && nums.length >= 2 && !/total|invested|p&l|returns|day/i.test(name[1]) ? [{ name: name[1].trim(), value: nums[nums.length - 1] }] : [];
  }).filter((r) => r.value > 0);
  if (rows.length < 2) return retake();
  const cls = (n: string): 0 | 1 | 2 => (/gold|silver/i.test(n) ? 2 : /debt|bond|gilt|liquid|income fund|treasury|fd\b/i.test(n) ? 1 : 0);
  const total = rows.reduce((s, r) => s + r.value, 0);
  const share = [0, 1, 2].map((c) => rows.filter((r) => cls(r.name) === c).reduce((s, r) => s + r.value, 0) / total * 100);
  const labels = ['Equity', 'Debt', 'Gold and other'];
  return {
    kind: 'answer', advisor: 'cfa',
    steps: ['Read the text on this device', `Found ${rows.length} holdings`, 'Grouped by asset type'],
    card: {
      tag: 'Holdings read', big: `${rows.length} holdings`, sub: `Worth about ${money(total, currency)}`,
      bar: share.map((n, i) => ({ n, l: `${labels[i]} ${Math.round(n)}%`, tone: i })).filter((b) => b.n > 0.5),
      rows: [...rows].sort((a, b) => b.value - a.value).slice(0, 3).map((r) => ({ k: r.name, v: money(r.value, currency) })),
      note: 'Screenshots differ by broker, so check these against your app. Importing is not available yet: add holdings on the Wealth page.',
    },
  };
}
export type { Facts };
