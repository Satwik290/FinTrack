import type { Calculator, InputDef, PrefillData, Result, Values } from './types.ts';
import { pmt, validate } from './math.ts';

export interface Schedule {
  payment: number;
  months: number;
  interest: number;
  series: { x: number; balance: number }[];
}

/** Month-by-month payoff with an optional extra payment; hard-capped at n + 1 iterations. */
export function amortize(principal: number, ratePct: number, years: number, extra = 0): Schedule {
  const n = Math.round(years * 12);
  const payment = pmt(principal, ratePct, n);
  const r = ratePct / 1200;
  const series = [{ x: 0, balance: principal }];
  let bal = principal;
  let interest = 0;
  let m = 0;
  while (bal > 0.005 && m < n + 1) {
    const i = bal * r;
    interest += i;
    bal = Math.max(0, bal - Math.min(bal + i, payment + extra) + i);
    m++;
    if (m % 12 === 0) series.push({ x: m / 12, balance: bal < 0.005 ? 0 : bal });
  }
  if (m % 12 !== 0) series.push({ x: Math.ceil(m / 12), balance: 0 });
  return { payment, months: m, interest, series };
}

export const loanInputs = (maxYears: number, minYears: number): InputDef[] => [
  { key: 'principal', label: 'Loan amount', kind: 'money', default: 100000, min: 1, max: 1e10, step: 1000 },
  { key: 'ratePct', label: 'Interest rate (yearly)', kind: 'percent', default: 7, min: 0, max: 60, step: 0.1, help: 'Example rate. Enter your own.' },
  { key: 'years', label: 'Loan term', kind: 'years', default: Math.min(5, maxYears), min: minYears, max: maxYears, step: 0.5 },
];

export const prefillLargestLiability = (d: PrefillData): Partial<Values> => {
  const top = d.liabilities.filter((l) => l.balance >= 1 && l.ratePct <= 60).sort((a, b) => b.balance - a.balance)[0];
  return top ? { principal: top.balance, ratePct: top.ratePct } : {};
};

const inputs = loanInputs(40, 0.5);

export const loanEmi: Calculator = {
  slug: 'loan-emi',
  title: 'Loan EMI Calculator',
  shortDescription: 'Work out the monthly payment, total interest and total cost of a fixed-rate loan.',
  inputs,
  compute(v: Values): Result {
    const message = validate(inputs, v);
    if (message) return { rows: [], message };
    const s = amortize(v.principal, v.ratePct, v.years);
    const total = s.payment * Math.round(v.years * 12);
    return {
      headline: { label: 'Monthly payment', value: s.payment, kind: 'money' },
      rows: [
        { label: 'Total interest', value: total - v.principal, kind: 'money' },
        { label: 'Total paid', value: total, kind: 'money' },
      ],
      series: s.series,
      seriesKeys: ['balance'],
    };
  },
  prefill: prefillLargestLiability,
  seo: {
    pageTitle: 'Loan EMI Calculator: Monthly Payment and Interest',
    metaDescription:
      'Enter the loan amount, yearly interest rate and term to see your monthly EMI, the total interest you will pay and how the balance falls each year.',
    intro:
      'An EMI is the fixed amount you pay every month until a loan is cleared. It bundles interest and repayment of the borrowed sum into one number, so you can plan around it. This calculator takes the amount you borrow, the yearly interest rate and the term, then shows the monthly payment, the interest over the whole loan and the full cost. Try different terms to see how a longer loan lowers the payment but raises the interest.',
    howItWorks:
      'The monthly rate is the yearly rate divided by twelve. The payment is the amount that, paid once a month for every month of the term, brings the balance to exactly zero: principal times the monthly rate, divided by one minus the monthly growth factor raised to the negative number of months. Total paid is the payment times the number of months, and total interest is that figure minus the amount borrowed. If the rate is zero, the payment is simply the amount divided by the months. The chart shows the remaining balance at the end of each year. Rates here are examples only; use the rate on your own loan offer.',
    faq: [
      {
        q: 'What does EMI stand for?',
        a: 'Equated monthly instalment. It is the same payment each month, covering both interest and part of the amount borrowed.',
      },
      {
        q: 'Why is most of my early payment interest?',
        a: 'Interest is charged on the balance still owed. At the start the balance is highest, so interest takes the larger share. As the balance falls, more of each payment goes to repaying it.',
      },
      {
        q: 'Does a longer term save money?',
        a: 'It lowers the monthly payment but increases the total interest, because you owe money for longer. A shorter term does the opposite.',
      },
      {
        q: 'Does this include fees or insurance?',
        a: 'No. It covers interest and repayment only. Processing fees, insurance and taxes depend on your lender and are not included.',
      },
      {
        q: 'Is the rate fixed or floating?',
        a: 'The calculator assumes one rate for the whole term. If your rate changes, rerun it with the new rate and the balance still owed.',
      },
    ],
    related: ['mortgage', 'debt-payoff', 'compound-interest'],
  },
};
