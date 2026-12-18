import type { Calculator, InputDef, Result, Values } from './types.ts';
import { validate } from './math.ts';

const inputs: InputDef[] = [
  { key: 'principal', label: 'Starting amount', kind: 'money', default: 10000, min: 0, max: 1e10, step: 1000 },
  { key: 'ratePct', label: 'Interest rate (yearly)', kind: 'percent', default: 8, min: 0, max: 60, step: 0.1, help: 'Example rate. Enter your own.' },
  { key: 'years', label: 'Time', kind: 'years', default: 10, min: 1, max: 60, step: 1 },
  { key: 'compoundsPerYear', label: 'Times compounded per year', kind: 'number', default: 12, min: 1, max: 365, step: 1, help: '12 means monthly, 1 means yearly.' },
  { key: 'monthlyAdd', label: 'Monthly addition', kind: 'money', default: 0, min: 0, max: 1e9, step: 100, help: 'Added at the end of every month.' },
];

export const compoundInterest: Calculator = {
  slug: 'compound-interest',
  title: 'Compound Interest Calculator',
  shortDescription: 'See how a lump sum and regular additions grow when interest earns interest.',
  inputs,
  compute(v: Values): Result {
    const message = validate(inputs, v);
    if (message) return { rows: [], message };
    const g = Math.pow(1 + v.ratePct / 100 / v.compoundsPerYear, v.compoundsPerYear / 12);
    const i = g - 1; // effective monthly rate
    const at = (m: number) => {
      const growth = Math.pow(g, m);
      const adds = i === 0 ? v.monthlyAdd * m : (v.monthlyAdd * (growth - 1)) / i;
      return { balance: v.principal * growth + adds, contributed: v.principal + v.monthlyAdd * m };
    };
    const months = Math.round(v.years * 12);
    const series: { x: number; balance: number; contributed: number }[] = [];
    for (let y = 0; y <= Math.ceil(months / 12); y++) series.push({ x: y, ...at(Math.min(y * 12, months)) });
    const end = at(months);
    return {
      headline: { label: 'Final amount', value: end.balance, kind: 'money' },
      rows: [
        { label: 'Total contributed', value: end.contributed, kind: 'money' },
        { label: 'Interest earned', value: end.balance - end.contributed, kind: 'money' },
      ],
      series,
      seriesKeys: ['balance', 'contributed'],
    };
  },
  seo: {
    pageTitle: 'Compound Interest Calculator: Growth Over Time',
    metaDescription:
      'Enter a starting amount, yearly rate, time and optional monthly additions to see the final balance, what you put in and the interest earned on top.',
    intro:
      'Compound interest means you earn interest on the interest you already earned, not just on the original sum. Over a few years the difference looks small; over decades it becomes the main driver of growth. This calculator lets you set a starting amount, a yearly rate, how often interest is added and an optional monthly top-up, then shows the final balance and how much of it came from your own pocket versus interest.',
    howItWorks:
      'Your starting amount is multiplied by one plus the rate divided by the compounding frequency, raised to the number of compounding periods. Monthly additions are treated as deposits at the end of each month and grow at the matching monthly rate, which is the compounding factor converted to a one-month step. Contributed money is the starting amount plus every deposit, and interest earned is the final balance minus that. At a zero rate nothing grows, so the result is plain addition. The chart compares the balance with the money you paid in, year by year. Rates here are examples only, so use the rate that applies to your own account.',
    faq: [
      { q: 'What is the difference between simple and compound interest?', a: 'Simple interest is paid only on the original amount. Compound interest is paid on the original amount plus interest already added, so growth speeds up over time.' },
      { q: 'Does compounding more often help?', a: 'Yes, but only slightly. Moving from yearly to monthly compounding adds a little; the rate and the time you leave the money matter far more.' },
      { q: 'When are monthly additions counted?', a: 'At the end of each month. A deposit made at the start of a month would earn one extra month of interest, so real results can be a touch higher.' },
      { q: 'Does this account for tax or inflation?', a: 'No. The result is before tax and in future terms. Use the inflation calculator to see what the final amount might buy in today\'s terms.' },
      { q: 'Can I use it for a loan?', a: 'It shows how a balance grows, which is also how unpaid loan interest can build. For repayments, the loan calculators are a better fit.' },
    ],
    related: ['sip', 'inflation', 'savings-goal'],
  },
};
