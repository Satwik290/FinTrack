import type { Calculator, InputDef, PrefillData, Result, Values } from './types.ts';
import { fv, monthlyFor, validate } from './math.ts';
import { isoInMonths } from './dates.ts';

const inputs: InputDef[] = [
  { key: 'currentAge', label: 'Current age', kind: 'years', default: 30, min: 16, max: 80, step: 1 },
  { key: 'retireAge', label: 'Retirement age', kind: 'years', default: 65, min: 17, max: 90, step: 1 },
  { key: 'monthlySpend', label: 'Monthly spending in retirement (today\'s money)', kind: 'money', default: 2000, min: 1, max: 1e9, step: 50 },
  { key: 'saved', label: 'Already saved', kind: 'money', default: 0, min: 0, max: 1e10, step: 1000 },
  { key: 'monthlySaving', label: 'Monthly saving', kind: 'money', default: 500, min: 0, max: 1e9, step: 50 },
  { key: 'returnPct', label: 'Expected return (yearly)', kind: 'percent', default: 7, min: 0, max: 30, step: 0.1, help: 'Example rate. Enter your own.' },
  { key: 'inflationPct', label: 'Inflation (yearly)', kind: 'percent', default: 3, min: 0, max: 30, step: 0.1, help: 'Example rate. Enter your own.' },
  { key: 'withdrawalPct', label: 'Withdrawal rate (yearly)', kind: 'percent', default: 4, min: 0.1, max: 20, step: 0.1, help: 'Example rate. Enter your own. Share of the corpus you plan to draw each year. 4 is a common rule of thumb.' },
];

export const retirement: Calculator = {
  slug: 'retirement',
  title: 'Retirement Calculator',
  shortDescription: 'Estimate the corpus a retirement lifestyle needs and whether your saving gets there.',
  inputs,
  compute(v: Values): Result {
    const message = validate(inputs, v);
    if (message) return { rows: [], message };
    if (v.retireAge <= v.currentAge) {
      return { rows: [], message: 'Retirement age must be higher than your current age' };
    }
    const years = v.retireAge - v.currentAge;
    const months = years * 12;
    const needed = (v.monthlySpend * 12 * Math.pow(1 + v.inflationPct / 100, years)) / (v.withdrawalPct / 100);
    const projected = fv(v.monthlySaving, v.returnPct, months, v.saved);
    return {
      headline: { label: 'Shortfall', value: Math.max(0, needed - projected), kind: 'money' },
      rows: [
        { label: 'Corpus needed', value: needed, kind: 'money' },
        { label: 'Projected corpus', value: projected, kind: 'money' },
        { label: 'Extra monthly saving needed', value: Math.max(0, monthlyFor(needed, v.returnPct, months, v.saved) - v.monthlySaving), kind: 'money' },
      ],
    };
  },
  prefill(d: PrefillData): Partial<Values> {
    const out: Partial<Values> = {};
    if (Number.isFinite(d.netWorth) && (d.netWorth as number) > 0) out.saved = d.netWorth as number;
    if (Number.isFinite(d.monthlySpend) && (d.monthlySpend as number) > 0) out.monthlySpend = d.monthlySpend as number;
    return out;
  },
  goal: (v: Values, r: Result) => ({
    title: 'Retirement corpus',
    target: r.rows[0]?.value ?? 0,
    deadline: isoInMonths((v.retireAge - v.currentAge) * 12),
  }),
  seo: {
    pageTitle: 'Retirement Calculator: Corpus Needed and Saving Gap',
    metaDescription:
      'Estimate the retirement corpus your spending needs after inflation, what your savings may grow to, and the extra monthly amount that would close the gap.',
    intro:
      'Retirement planning comes down to two numbers: how much you will need on the day you stop working, and how much your current saving is likely to reach. This calculator estimates both from your ages, your spending in today\'s money, what you have saved and what you add each month. It is a planning aid for exploring scenarios, not personal financial advice.',
    howItWorks:
      'First your monthly spending is raised by the inflation rate for each year until retirement, so the figure reflects future prices. That yearly spending is then divided by the withdrawal rate to get the corpus needed. This follows the 4 percent style rule of thumb, which says a portfolio can fund roughly 4 percent of its starting value in yearly spending. It is a rough guide, not a guarantee. Your projected corpus is your current savings grown at the expected return, plus monthly deposits grown the same way. The shortfall is the corpus needed minus the projection, or zero if you are ahead. The extra monthly amount is what you would add on top of your current saving to close the gap. With zero return and zero inflation, every step becomes plain arithmetic.',
    faq: [
      { q: 'What is the 4 percent rule?', a: 'It is a rule of thumb that you can withdraw about 4 percent of your starting retirement savings each year and have it last for decades. Real outcomes depend on markets, costs and how long you live, so treat it as a rough guide.' },
      { q: 'Why enter spending in today\'s money?', a: 'It is easier to judge. The calculator then raises it for inflation to the year you retire, so you do not have to guess future prices.' },
      { q: 'Which return should I use?', a: 'Use a cautious figure you could live with if markets disappoint. The result changes a lot with the return, so try a few values.' },
      { q: 'Does this include pensions or other income?', a: 'No. If you expect a pension or rental income, lower the spending figure by that amount to see the part your savings must cover.' },
      { q: 'Is this financial advice?', a: 'No. It is a general estimate based on the numbers you enter. For decisions about your own retirement, speak to a qualified adviser.' },
    ],
    related: ['sip', 'inflation', 'compound-interest'],
  },
};
