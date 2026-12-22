import { greetingFrom, answerFrom } from './copy';
import type { HealthReport, Pillar, Status } from './health.types';

const p = (id: Pillar['id'], name: string, status: Status, headline: string, next?: string): Pillar => ({
  id,
  name,
  advisor: 'CA',
  status,
  headline,
  metrics: [],
  next: next ? { label: next, kind: 'open', target: '/x' } : undefined,
});
const report = (pillars: Pillar[]): HealthReport => ({
  score: 50,
  covered: pillars.filter((x) => x.status !== 'nodata').length,
  total: 6,
  region: 'IN',
  pillars,
});

describe('greetingFrom', () => {
  it('names the act pillar first', () => {
    const r = report([
      p('cashflow', 'Income and cash flow', 'good', 'You keep 25% of what you earn'),
      p('debt', 'Debt and credit', 'act', 'Loan payments take 45% of your income'),
    ]);
    expect(greetingFrom(r)).toContain('Loan payments take 45% of your income');
  });

  it('falls back to a good pillar', () => {
    const r = report([p('cashflow', 'Income and cash flow', 'good', 'You keep 25% of what you earn')]);
    expect(greetingFrom(r)).toContain('You keep 25% of what you earn');
  });

  it('uses a watch pillar before a good one', () => {
    const r = report([
      p('cashflow', 'Income and cash flow', 'good', 'You keep 25% of what you earn'),
      p('liquidity', 'Saving and liquidity', 'watch', 'About 4 months of expenses covered'),
    ]);
    expect(greetingFrom(r)).toContain('About 4 months of expenses covered');
  });

  it('for an empty report asks the user to add transactions', () => {
    const r = report([p('cashflow', 'Income and cash flow', 'nodata', 'Nothing to check yet')]);
    expect(greetingFrom(r)).toBe('Add a few transactions and I will start checking your money.');
  });
});

describe('answerFrom habits', () => {
  it('a question about where documents are kept routes to habits', () => {
    const r = report([p('habits', 'Habits and hygiene', 'watch', 'A few habits to tidy')]);
    expect(answerFrom('where is my will kept', r)).toContain('A few habits to tidy');
  });
});

describe('answerFrom', () => {
  const r = report([
    p('liquidity', 'Saving and liquidity', 'watch', 'About 4 months of expenses covered', 'Build your emergency fund'),
    p('investing', 'Investing', 'good', 'Your investments are spread out'),
  ]);

  it('routes an emergency-fund question to liquidity', () => {
    const a = answerFrom('how many months of emergency fund do I have', r);
    expect(a).toContain('Saving and liquidity');
    expect(a).toContain('About 4 months of expenses covered');
    expect(a).toContain('Build your emergency fund');
  });

  it('includes the pillar note, so the payoff order is not lost', () => {
    const withNote = report([
      { ...p('debt', 'Debt and credit', 'act', 'Loan payments take 45% of your income', 'See your payoff order'), note: 'Pay extra on loans in this order: B (20%), A (10%).' },
    ]);
    expect(answerFrom('which loan should I pay off first', withNote)).toContain('B (20%), A (10%)');
  });

  it('routes a mutual fund question to investing, not liquidity', () => {
    expect(answerFrom('is my mutual fund portfolio ok', r)).toContain('Investing');
  });

  it('returns null for an unrelated question', () => {
    expect(answerFrom('what is the capital of France', r)).toBeNull();
  });

  it('returns null when the matching pillar has no data', () => {
    const nd = report([p('liquidity', 'Saving and liquidity', 'nodata', 'Nothing to check yet')]);
    expect(answerFrom('emergency fund?', nd)).toBeNull();
  });
});

describe('answerFrom tax, retirement and estate', () => {
  const tre: Pillar = {
    id: 'tax-retirement-estate', name: 'Tax, retirement and estate', advisor: 'CA', status: 'act',
    headline: 'Tax: x', metrics: [], note: 'Estimate.',
    sections: [
      { id: 'tax', title: 'Tax', status: 'act', headline: 'The new regime would save about 2,000', metrics: [], note: 'Estimate for FY 2026-27, confirm with your CA before filing.' },
      { id: 'retirement', title: 'Retirement', status: 'watch', headline: 'You are at 80% of the pace you need', metrics: [] },
      { id: 'estate', title: 'Estate', status: 'nodata', headline: 'No accounts or will recorded yet', metrics: [] },
    ],
  };
  it('"old or new regime" returns the tax section headline', () => {
    expect(answerFrom('old or new regime for me', report([tre]))).toContain('The new regime would save about 2,000');
  });
  it('"how is my retirement" returns the retirement section', () => {
    expect(answerFrom('how is my retirement', report([tre]))).toContain('80% of the pace');
  });
  it('a nodata pillar returns its gate message for a tax question', () => {
    const gated: Pillar = { ...tre, status: 'nodata', headline: 'Tax checks are being reviewed', note: undefined, sections: undefined };
    expect(answerFrom('which regime saves tax', report([gated]))).toContain('Tax checks are being reviewed');
  });
});
