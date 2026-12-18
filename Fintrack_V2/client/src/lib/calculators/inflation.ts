import type { Calculator, InputDef, Result, Values } from './types.ts';
import { validate } from './math.ts';

const inputs: InputDef[] = [
  { key: 'amount', label: 'Amount today', kind: 'money', default: 1000, min: 0, max: 1e12, step: 100 },
  { key: 'ratePct', label: 'Inflation rate (yearly)', kind: 'percent', default: 5, min: 0, max: 100, step: 0.1, help: 'Example rate. Enter your own.' },
  { key: 'years', label: 'Years ahead', kind: 'years', default: 10, min: 1, max: 100, step: 1 },
];

export const inflation: Calculator = {
  slug: 'inflation',
  title: 'Inflation Calculator',
  shortDescription: 'See what today\'s money could cost, or buy, after years of rising prices.',
  inputs,
  compute(v: Values): Result {
    const message = validate(inputs, v);
    if (message) return { rows: [], message };
    const f = 1 + v.ratePct / 100;
    const series = Array.from({ length: Math.ceil(v.years) + 1 }, (_, y) => ({ x: y, cost: v.amount * Math.pow(f, Math.min(y, v.years)) }));
    return {
      headline: { label: 'Future cost of the same things', value: v.amount * Math.pow(f, v.years), kind: 'money' },
      rows: [{ label: 'What today\'s amount buys then', value: v.amount / Math.pow(f, v.years), kind: 'money' }],
      series,
      seriesKeys: ['cost'],
    };
  },
  seo: {
    pageTitle: 'Inflation Calculator: Future Cost and Buying Power',
    metaDescription:
      'Enter an amount, a yearly inflation rate and a number of years to see what the same goods could cost later and how much today\'s money would buy.',
    intro:
      'Inflation is the slow rise in prices that makes the same money buy less each year. Something that costs 100 now will cost more in ten years, and a sum sitting idle quietly loses buying power. This calculator takes an amount, an assumed yearly inflation rate and a number of years, then shows both sides: what the same items could cost later, and how little today\'s amount might buy by then.',
    howItWorks:
      'The future cost is the amount multiplied by one plus the inflation rate, raised to the number of years. Buying power runs the other way: today\'s amount divided by that same factor tells you what it is worth in the prices of that future year. If inflation is zero, prices do not move and both figures equal the amount you entered. The chart shows the cost of the same basket of goods at the end of each year. Inflation varies from year to year and place to place, so the rate here is only an example and not a forecast.',
    faq: [
      { q: 'What inflation rate should I use?', a: 'Use the long-run average for the prices that matter to you, such as the official figure for your area. Trying two or three rates shows how sensitive the answer is.' },
      { q: 'Why is buying power lower than the amount?', a: 'Because prices rise, each unit of money buys a smaller share of goods later. The result shows today\'s amount in future prices.' },
      { q: 'Does inflation affect savings?', a: 'Yes. If your savings earn less than inflation, their real value shrinks even while the balance grows.' },
      { q: 'Is inflation the same for everything?', a: 'No. Education, healthcare and housing often rise faster than the average, so a higher rate may suit those goals.' },
    ],
    related: ['compound-interest', 'retirement', 'savings-goal'],
  },
};
