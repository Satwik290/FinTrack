import type { Calculator, InputDef, PrefillData, Result, Values } from './types.ts';
import { fv, validate } from './math.ts';

const inputs: InputDef[] = [
  { key: 'monthly', label: 'Monthly investment', kind: 'money', default: 500, min: 1, max: 1e9, step: 100 },
  { key: 'ratePct', label: 'Expected return (yearly)', kind: 'percent', default: 8, min: 0, max: 60, step: 0.1, help: 'Example rate. Enter your own.' },
  { key: 'years', label: 'Time', kind: 'years', default: 10, min: 1, max: 60, step: 1 },
  { key: 'stepUpPct', label: 'Yearly step-up', kind: 'percent', default: 0, min: 0, max: 100, step: 1, help: 'Example rate. Enter your own. Raises the monthly amount by this percent at the start of each new year.' },
];

export const sip: Calculator = {
  slug: 'sip',
  title: 'SIP Calculator',
  shortDescription: 'Estimate what a fixed monthly investment could grow to, with an optional yearly step-up.',
  inputs,
  compute(v: Values): Result {
    const message = validate(inputs, v);
    if (message) return { rows: [], message };
    const months = Math.round(v.years * 12);
    const mg = 1 + v.ratePct / 1200;
    let bal = 0;
    let invested = 0;
    let done = 0;
    const series = [{ x: 0, balance: 0, invested: 0 }];
    for (let y = 0; done < months; y++) {
      const k = Math.min(12, months - done);
      const dep = v.monthly * Math.pow(1 + v.stepUpPct / 100, y);
      bal = bal * Math.pow(mg, k) + fv(dep, v.ratePct, k);
      invested += dep * k;
      done += k;
      series.push({ x: y + 1, balance: bal, invested });
    }
    return {
      headline: { label: 'Future value', value: bal, kind: 'money' },
      rows: [
        { label: 'Total invested', value: invested, kind: 'money' },
        { label: 'Estimated gains', value: bal - invested, kind: 'money' },
      ],
      series,
      seriesKeys: ['balance', 'invested'],
    };
  },
  prefill: (d: PrefillData): Partial<Values> =>
    typeof d.mfSipMonthly === 'number' && d.mfSipMonthly > 0 ? { monthly: d.mfSipMonthly } : {},
  seo: {
    pageTitle: 'SIP Calculator: Future Value of Monthly Investing',
    metaDescription:
      'Enter a monthly amount, an expected yearly return and a time period, with an optional yearly step-up, to estimate your future value and total gains.',
    intro:
      'A systematic investment plan puts the same amount into an investment every month instead of one large sum. It spreads your buying across good and bad months and builds the habit of investing on a schedule. This calculator estimates what those deposits could be worth after a number of years at an expected return, and lets you raise the monthly amount each year as your income grows.',
    howItWorks:
      'Each deposit is made at the end of a month and earns the yearly return divided by twelve for every month it stays invested. The future value of a year of deposits is the deposit times the monthly growth factor minus one, divided by the monthly rate. With a step-up, the deposit rises by the chosen percent at the start of every new year, and the earlier balance keeps growing alongside it. Gains are the future value minus everything you put in. With a zero return, the result is just the deposits added up. The return is an assumption, not a promise, and real markets move up and down.',
    faq: [
      { q: 'Is the return guaranteed?', a: 'No. The return you enter is an assumption. Actual investments rise and fall, so treat the result as one possible outcome.' },
      { q: 'What does the yearly step-up do?', a: 'It raises your monthly amount by a set percent every year. With a 10 percent step-up, a deposit of 1000 becomes 1100 in year two and 1210 in year three.' },
      { q: 'Why does starting early matter so much?', a: 'Early deposits stay invested longer, so they get more months to earn returns on returns. Doubling the time usually matters more than doubling the amount.' },
      { q: 'Are fees and tax included?', a: 'No. Fund charges and tax on gains lower real results, so use a slightly cautious return if you want a safer estimate.' },
      { q: 'Can I start with a lump sum as well?', a: 'Not here. The compound interest calculator takes a starting amount together with monthly additions.' },
    ],
    related: ['compound-interest', 'savings-goal', 'retirement'],
  },
};
