import type { Calculator, InputDef, PrefillData, Result, Values } from './types.ts';
import { validate } from './math.ts';
import { isoInMonths } from './dates.ts';

const inputs: InputDef[] = [
  { key: 'monthlySpend', label: 'Monthly spending', kind: 'money', default: 2000, min: 1, max: 1e9, step: 50, help: 'Essentials only: rent, food, bills, loan payments, insurance.' },
  { key: 'monthsCover', label: 'Months to cover', kind: 'months', default: 6, min: 1, max: 36, step: 1 },
  { key: 'saved', label: 'Already set aside', kind: 'money', default: 0, min: 0, max: 1e10, step: 100 },
];

export const emergencyFund: Calculator = {
  slug: 'emergency-fund',
  title: 'Emergency Fund Calculator',
  shortDescription: 'Find how large your safety cushion should be and how far along you are.',
  inputs,
  compute(v: Values): Result {
    const message = validate(inputs, v);
    if (message) return { rows: [], message };
    const target = v.monthlySpend * v.monthsCover;
    return {
      headline: { label: 'Emergency fund target', value: target, kind: 'money' },
      rows: [
        { label: 'Still needed', value: Math.max(0, target - v.saved), kind: 'money' },
        { label: 'Months of cover you have', value: v.saved / v.monthlySpend, kind: 'months' },
      ],
    };
  },
  prefill(d: PrefillData): Partial<Values> {
    return Number.isFinite(d.monthlySpend) && (d.monthlySpend as number) > 0 ? { monthlySpend: d.monthlySpend as number } : {};
  },
  goal: (v: Values, r: Result) => ({
    title: 'Emergency fund',
    target: r.headline?.value ?? v.monthlySpend * v.monthsCover,
    deadline: isoInMonths(12),
  }),
  seo: {
    pageTitle: 'Emergency Fund Calculator: How Much Should You Keep?',
    metaDescription:
      'Multiply your monthly essential spending by the months of cover you want to see your emergency fund target and how much is still missing.',
    intro:
      'An emergency fund is money kept aside for the things you cannot plan: a lost job, a medical bill, a sudden repair. The useful question is how much is enough. This calculator turns your monthly spending and the number of months you want to be covered into a target, then compares it with what you have set aside.',
    howItWorks:
      'The target is your monthly essential spending times the months of cover. Essential means the costs that continue even in a bad month, such as housing, food, utilities, insurance and loan payments. Subtract what you have already set aside to see what is still needed. Dividing your savings by your monthly spending shows how many months you could cover today. Many people aim for three to six months as a rule of thumb, and more if their income is irregular or they support others.',
    faq: [
      { q: 'How many months should I cover?', a: 'Three to six months is a common rule of thumb. Choose the higher end if your income varies, you are the only earner, or your job is hard to replace quickly.' },
      { q: 'What counts as monthly spending here?', a: 'Use essentials only: housing, food, bills, transport, insurance and minimum debt payments. Leave out holidays and other spending you could pause.' },
      { q: 'Where should an emergency fund be kept?', a: 'Somewhere safe you can reach within a day or two, such as a savings account. It is for access, not for high returns.' },
      { q: 'Should I build it before paying off debt?', a: 'Many people build a small cushion first so a surprise bill does not go onto a card, then pay debt down and grow the fund.' },
      { q: 'Does the target include inflation?', a: 'No. Review your spending figure once a year so the target keeps up with rising costs.' },
    ],
    related: ['savings-goal', 'debt-payoff', 'net-worth'],
  },
};
