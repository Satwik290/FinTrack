import type { Calculator, InputDef, Result, Values } from './types.ts';
import { validate } from './math.ts';

const inputs: InputDef[] = [
  { key: 'assets', label: 'Total assets', kind: 'money', default: 500000, min: 0, max: 1e12, step: 1000, help: 'Cash, savings, investments, property and anything else you own.' },
  { key: 'liabilities', label: 'Total liabilities', kind: 'money', default: 200000, min: 0, max: 1e12, step: 1000, help: 'Loans, card balances and any other money you owe.' },
];

export const netWorth: Calculator = {
  slug: 'net-worth',
  title: 'Net Worth Calculator',
  shortDescription: 'Subtract what you owe from what you own to see your net worth.',
  inputs,
  compute(v: Values): Result {
    const message = validate(inputs, v);
    if (message) return { rows: [], message };
    return {
      headline: { label: 'Net worth', value: v.assets - v.liabilities, kind: 'money' },
      rows: [
        { label: 'Total assets', value: v.assets, kind: 'money' },
        { label: 'Total liabilities', value: v.liabilities, kind: 'money' },
      ],
    };
  },
  prefill(d) {
    const out: Values = {};
    if (Number.isFinite(d.totalAssets) && d.totalAssets! >= 0) out.assets = d.totalAssets!;
    if (Number.isFinite(d.totalLiabilities) && d.totalLiabilities! >= 0) out.liabilities = d.totalLiabilities!;
    return out;
  },
  seo: {
    pageTitle: 'Net Worth Calculator: Assets Minus Liabilities',
    metaDescription:
      'Add up what you own and what you owe to see your net worth in seconds, including when debts outweigh assets and the result is negative.',
    intro:
      'Net worth is a single number that shows where you stand financially: everything you own minus everything you owe. It ignores income and focuses on what you have actually built. Enter your total assets and total liabilities below to see the figure, and come back every few months to check that it is moving in the right direction.',
    howItWorks:
      'The calculation is one subtraction: total assets minus total liabilities. Assets include cash, bank balances, investments, retirement savings, property and vehicles at their current market value. Liabilities include home and car loans, card balances, personal loans and any other debt. A positive result means you own more than you owe. A negative result is allowed and simply means debts are currently larger than assets, which is common early in a career or after buying a home with a large loan.',
    faq: [
      {
        q: 'What counts as an asset?',
        a: 'Anything with market value that you own: cash, savings, investments, retirement accounts, property and vehicles. Use today\'s realistic selling value, not what you paid.',
      },
      {
        q: 'Can net worth be negative?',
        a: 'Yes. If you owe more than you own, the result is below zero. It is common with student loans or a recent mortgage and usually improves as debts are repaid.',
      },
      {
        q: 'How often should I check it?',
        a: 'Every three to six months is enough. Checking daily mostly measures market noise rather than real progress.',
      },
      {
        q: 'Is net worth the same as income?',
        a: 'No. Income is what you earn over a period. Net worth is what you hold at one moment after subtracting debts.',
      },
      {
        q: 'Should my home count?',
        a: 'Include it at a realistic market value and include the loan against it as a liability. Some people also track a figure without their home to see liquid wealth.',
      },
    ],
    related: ['debt-payoff', 'emergency-fund', 'retirement'],
  },
};
