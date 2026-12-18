import type { Calculator, InputDef, Result, Values } from './types.ts';
import { validate } from './math.ts';

const NEVER = 'Payments do not cover the interest, so this never pays off.';
const CAP = 1200;

const slot = (i: number, bal: number, rate: number, min: number): InputDef[] => [
  { key: `d${i}Balance`, label: `Debt ${i} balance`, kind: 'money', default: bal, min: 0, max: 1e9, step: 100, help: 'Leave at 0 if you do not use this slot.' },
  { key: `d${i}Rate`, label: `Debt ${i} interest rate (yearly)`, kind: 'percent', default: rate, min: 0, max: 100, step: 0.1, help: 'Example rate. Enter your own.' },
  { key: `d${i}Min`, label: `Debt ${i} minimum payment (monthly)`, kind: 'money', default: min, min: 0, max: 1e8, step: 10 },
];

const inputs: InputDef[] = [
  ...slot(1, 5000, 18, 150),
  ...slot(2, 2000, 9, 60),
  ...slot(3, 0, 0, 0),
  { key: 'extra', label: 'Extra payment (monthly)', kind: 'money', default: 0, min: 0, max: 1e8, step: 10 },
];

interface Debt { bal: number; rate: number; min: number }

/** Simulates payoff; the target debt gets everything left after minimums. null = never pays off. */
function simulate(start: Debt[], extra: number, order: (a: Debt, b: Debt) => number) {
  const debts = start.map((d) => ({ ...d }));
  const budget = start.reduce((s, d) => s + d.min, 0) + extra;
  let months = 0;
  let interest = 0;
  while (debts.some((d) => d.bal > 0.005) && months < CAP) {
    months++;
    let left = budget;
    for (const d of debts) {
      if (d.bal <= 0.005) continue;
      const i = (d.bal * d.rate) / 1200;
      d.bal += i;
      interest += i;
    }
    for (const d of debts) {
      const p = Math.min(d.bal, d.min);
      d.bal -= p;
      left -= p;
    }
    for (const d of debts.filter((x) => x.bal > 0.005).sort(order)) {
      const p = Math.min(d.bal, left);
      d.bal -= p;
      left -= p;
    }
  }
  return debts.some((d) => d.bal > 0.005) ? null : { months, interest };
}

export const debtPayoff: Calculator = {
  slug: 'debt-payoff',
  title: 'Debt Payoff Calculator',
  shortDescription: 'Compare the avalanche and snowball methods to see which clears your debts sooner and cheaper.',
  inputs,
  compute(v: Values): Result {
    const message = validate(inputs, v);
    if (message) return { rows: [], message };
    const debts: Debt[] = [1, 2, 3]
      .map((i) => ({ bal: v[`d${i}Balance`], rate: v[`d${i}Rate`], min: v[`d${i}Min`] }))
      .filter((d) => d.bal > 0);
    if (!debts.length) return { rows: [], message: 'Enter the balance of at least one debt.' };
    const av = simulate(debts, v.extra, (a, b) => b.rate - a.rate);
    const sn = simulate(debts, v.extra, (a, b) => a.bal - b.bal);
    if (!av || !sn) {
      // Name the slot when its minimum can't cover its own interest and nothing extra is added.
      const idx = v.extra > 0 ? -1 : [1, 2, 3].findIndex((i) => v[`d${i}Balance`] > 0 && v[`d${i}Min`] < (v[`d${i}Balance`] * v[`d${i}Rate`]) / 1200);
      return { rows: [], message: idx >= 0 ? `Debt ${idx + 1}: the minimum payment does not cover its monthly interest. Enter the real minimum.` : NEVER };
    }
    const diff = Math.abs(av.months - sn.months);
    const better = av.months <= sn.months ? 'avalanche' : 'snowball';
    return {
      headline: { label: diff ? `Months saved with ${better}` : 'Months saved (methods tie)', value: diff, kind: 'months' },
      rows: [
        { label: 'Avalanche months', value: av.months, kind: 'months' },
        { label: 'Avalanche interest', value: av.interest, kind: 'money' },
        { label: 'Snowball months', value: sn.months, kind: 'months' },
        { label: 'Snowball interest', value: sn.interest, kind: 'money' },
      ],
    };
  },
  prefill(d) {
    if (!d.liabilities.length) return {};
    const out: Values = {};
    const top = [...d.liabilities].sort((a, b) => b.balance - a.balance).slice(0, 3);
    // Unused slots must not keep the sample debts.
    for (let i = top.length + 1; i <= 3; i++) out[`d${i}Balance`] = 0;
    top.forEach((l, idx) => {
        const i = idx + 1;
        out[`d${i}Balance`] = l.balance;
        out[`d${i}Rate`] = l.ratePct;
        if (l.emi !== undefined && l.emi > 0) out[`d${i}Min`] = l.emi;
      });
    return out;
  },
  seo: {
    pageTitle: 'Debt Payoff Calculator: Avalanche vs Snowball',
    metaDescription:
      'Enter up to three debts and an optional extra monthly payment to compare the avalanche and snowball methods by months to debt-free and total interest.',
    intro:
      'When you owe on several loans or cards, the order you attack them in changes how long it takes and how much interest you pay. The avalanche method targets the highest interest rate first. The snowball method targets the smallest balance first, so debts disappear sooner and the wins come quicker. Enter up to three debts and any extra amount you can add each month, and this calculator runs both plans side by side.',
    howItWorks:
      'Each month, interest is added to every balance at the yearly rate divided by twelve. Then every debt gets its minimum payment, and whatever is left of your total monthly budget goes to one target debt. That budget stays the same all the way through, so when a debt is cleared its old minimum rolls onto the next target. Avalanche picks the target with the highest rate, snowball the one with the smallest balance. The headline shows the months the faster method saves over the other. If minimums plus extra cannot cover the interest, the debt never shrinks, and the tool says so instead of running forever. Rates here are examples only; use the rates on your own statements.',
    faq: [
      {
        q: 'Which method is better, avalanche or snowball?',
        a: 'Avalanche usually costs less interest because it removes the most expensive debt first. Snowball can finish sooner in some cases and gives early wins that help people stick to the plan.',
      },
      {
        q: 'What if I have only one debt?',
        a: 'Fill in just the first slot. Both methods then give the same answer, and the extra payment simply shortens the time.',
      },
      {
        q: 'Why does it say the debt never pays off?',
        a: 'Your payments are smaller than the interest charged each month, so the balance grows or stays flat. Raise the minimum or add an extra payment.',
      },
      {
        q: 'Do I have to pay the extra amount every month?',
        a: 'The calculator assumes you do. If your extra payment varies, use a typical amount or rerun it when your budget changes.',
      },
      {
        q: 'Are fees and new borrowing included?',
        a: 'No. Late fees, annual card charges and new purchases are left out, so real results can run a little longer.',
      },
    ],
    related: ['loan-emi', 'savings-goal', 'net-worth'],
  },
};
