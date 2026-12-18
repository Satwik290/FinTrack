import type { Calculator, InputDef, PrefillData, Result, Values } from './types.ts';
import { monthlyFor, validate } from './math.ts';
import { isoInMonths } from './dates.ts';

const inputs: InputDef[] = [
  { key: 'target', label: 'Goal amount', kind: 'money', default: 10000, min: 1, max: 1e10, step: 100 },
  { key: 'saved', label: 'Already saved', kind: 'money', default: 0, min: 0, max: 1e10, step: 100 },
  { key: 'months', label: 'Time to reach it', kind: 'months', default: 24, min: 1, max: 600, step: 1 },
  { key: 'ratePct', label: 'Savings return (yearly)', kind: 'percent', default: 3, min: 0, max: 30, step: 0.1, help: 'Example rate. Enter your own. Use 0 if the money sits in plain cash.' },
];

export const savingsGoal: Calculator = {
  slug: 'savings-goal',
  title: 'Savings Goal Calculator',
  shortDescription: 'Work out how much to set aside each month to reach a target by a date.',
  inputs,
  compute(v: Values): Result {
    const message = validate(inputs, v);
    if (message) return { rows: [], message };
    const monthly = monthlyFor(v.target, v.ratePct, v.months, v.saved);
    return {
      headline: { label: 'Monthly saving needed', value: monthly, kind: 'money' },
      rows: [
        { label: 'Total you will deposit', value: monthly * v.months, kind: 'money' },
        { label: 'Still to reach', value: Math.max(0, v.target - v.saved), kind: 'money' },
      ],
    };
  },
  prefill(d: PrefillData): Partial<Values> {
    let best: { g: PrefillData['goals'][number]; ms: number } | null = null;
    for (const g of d.goals) {
      const ms = Date.parse(g.deadline) - Date.now();
      if (Number.isFinite(ms) && ms > 0 && g.target >= 1 && (!best || ms < best.ms)) best = { g, ms };
    }
    if (!best) return {};
    return {
      target: Math.min(1e10, best.g.target),
      saved: Math.min(1e10, Math.max(0, best.g.current)),
      months: Math.min(600, Math.max(1, Math.round(best.ms / 86400000 / 30.4375))),
    };
  },
  goal: (v: Values) => ({ title: 'Savings goal', target: v.target, deadline: isoInMonths(v.months) }),
  seo: {
    pageTitle: 'Savings Goal Calculator: Monthly Amount to Hit a Target',
    metaDescription:
      'Enter a goal amount, what you have saved, how many months you have and an optional return to see the monthly saving that gets you there.',
    intro:
      'Most savings goals start as a number and a date: a deposit for a car, a trip, a course fee. What is missing is the monthly amount that connects them. This calculator takes your target, what you already hold and the months you have, and tells you what to set aside each month. Add a return if the money sits in an account that pays interest.',
    howItWorks:
      'Your existing savings first grow on their own at the monthly rate, which is the yearly return divided by twelve. Whatever is still missing from the target after that growth must come from deposits. Each deposit is made at the end of a month and also earns the monthly rate until the deadline, so the calculator divides the gap by the growth factor of one deposit per month over your chosen period. If your return is zero, it is simple division: the gap divided by the number of months. If your savings already cover the target, the monthly amount shows as zero.',
    faq: [
      { q: 'What if I have already saved more than the goal?', a: 'The monthly amount shows as zero, because your existing savings, with any growth, already reach the target.' },
      { q: 'Should I enter a return?', a: 'Only if the money earns interest. For cash at home or in a current account, leave it at 0 and the result is plain division.' },
      { q: 'Does this account for inflation?', a: 'No. If the goal is far away and prices may rise, raise the target by the amount you expect, or use the inflation calculator first.' },
      { q: 'Can I save this as a goal in the app?', a: 'Yes. Inside the app you can turn the result into a tracked goal with the target and deadline filled in.' },
      { q: 'What if the monthly amount is too high?', a: 'Try a longer period or a smaller target. Doubling the months roughly halves the monthly amount when the return is low.' },
    ],
    related: ['emergency-fund', 'sip', 'compound-interest'],
  },
};
