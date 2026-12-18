import type { Calculator, Result, Values } from './types.ts';
import { validate } from './math.ts';
import { amortize, loanInputs, prefillLargestLiability } from './loan-emi.ts';

const inputs = [
  ...loanInputs(50, 1).map((i) => (i.key === 'years' ? { ...i, default: 25, step: 1 } : i.key === 'principal' ? { ...i, label: 'Mortgage amount', default: 300000 } : i.key === 'ratePct' ? { ...i, default: 6 } : i)),
  { key: 'extra', label: 'Extra monthly payment', kind: 'money' as const, default: 0, min: 0, max: 1e9, step: 100, help: 'Paid on top of the regular payment every month.' },
];

export const mortgage: Calculator = {
  slug: 'mortgage',
  title: 'Mortgage Calculator',
  shortDescription: 'See your mortgage payment and how much time and interest an extra monthly payment saves.',
  inputs,
  compute(v: Values): Result {
    const message = validate(inputs, v);
    if (message) return { rows: [], message };
    const n = Math.round(v.years * 12);
    const base = amortize(v.principal, v.ratePct, v.years);
    const s = v.extra > 0 ? amortize(v.principal, v.ratePct, v.years, v.extra) : base;
    return {
      headline: { label: 'Monthly payment', value: s.payment, kind: 'money' },
      rows: [
        { label: 'Total interest', value: s.interest, kind: 'money' },
        { label: 'Total paid', value: v.principal + s.interest, kind: 'money' },
        { label: 'Months saved', value: n - s.months, kind: 'months' },
        { label: 'Interest saved', value: base.interest - s.interest, kind: 'money' },
      ],
      series: s.series,
      seriesKeys: ['balance'],
    };
  },
  prefill: prefillLargestLiability,
  seo: {
    pageTitle: 'Mortgage Calculator with Extra Payment Savings',
    metaDescription:
      'Estimate your monthly mortgage payment and total interest, then add an extra monthly payment to see how many months and how much interest you save.',
    intro:
      'A mortgage is usually the largest loan a household takes on, and it runs for decades, so small changes matter. This calculator shows the regular monthly payment for the amount, rate and term you enter. It then lets you add an extra amount each month and compares the result with paying only the regular instalment, so you can see how much sooner the loan ends and how much interest you avoid.',
    howItWorks:
      'The regular payment is fixed so that the loan reaches zero at the end of the term. The calculator then steps through the loan one month at a time: interest for the month is the balance times the monthly rate, and everything paid beyond that interest reduces the balance. An extra payment is added to the regular one every month, which lowers the balance faster and so lowers the interest charged in later months. The loop stops when the balance reaches zero. Months saved is the original term minus the months actually needed, and interest saved is the difference in total interest between the two schedules. The chart plots the balance at the end of each year. Rates are examples only; use your own offer.',
    faq: [
      {
        q: 'How does an extra payment shorten a mortgage?',
        a: 'The extra amount goes straight to the balance. A lower balance means less interest next month, so more of the regular payment goes to repayment and the loan ends sooner.',
      },
      {
        q: 'Is it better to pay extra early or late in the term?',
        a: 'Early. Extra payments made while the balance is high avoid more months of interest than the same payments made near the end.',
      },
      {
        q: 'Does this include property tax or insurance?',
        a: 'No. It covers the loan itself only. Taxes, insurance and any fees are separate costs to add to your budget.',
      },
      {
        q: 'Can my lender refuse extra payments?',
        a: 'Some loans limit overpayments or charge a fee for them. Check your loan terms before you rely on the savings shown here.',
      },
      {
        q: 'What if my rate changes during the term?',
        a: 'The calculator assumes one rate throughout. If it changes, rerun it using the current balance, the new rate and the time remaining.',
      },
    ],
    related: ['loan-emi', 'debt-payoff', 'net-worth'],
  },
};
