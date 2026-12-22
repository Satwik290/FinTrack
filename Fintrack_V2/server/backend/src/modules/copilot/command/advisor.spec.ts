import { adviceTopic, isQuestion, portfolioAnswer, taxAnswer, type Answer, type TaxCtx } from './advisor';
import { billAction, holdingsAnswer, taxDocAnswer } from './documents';
import { FIXTURE_RULES } from '../../health/rules/tax/fixture';
import { IN } from '../../health/rules/IN';
import type { Facts } from '../../health/health.types';

const now = new Date(2026, 11, 22);
const facts = (over: Partial<Facts> = {}) => ({ taxProfile: null, txns: [], holdings: [], age: 30, profile: { riskProfile: 'balanced' }, ...over }) as unknown as Facts;
const ctx = (over: Partial<TaxCtx> = {}): TaxCtx => ({ rules: FIXTURE_RULES, filing: 'salaried', facts: facts(), now, currency: 'INR', ...over });
const ans = (r: unknown) => r as Answer;

describe('routing', () => {
  it.each([
    ['Old or new regime on ₹14,00,000?', 'regime'], ['Do I need to pay advance tax?', 'advance'],
    ['Can I claim a laptop for the business?', 'expense'], ['Is my portfolio balanced?', 'portfolio'],
  ])('%s -> %s', (t, topic) => expect(adviceTopic(t)).toBe(topic));
  it('leaves ordinary text alone', () => { expect(adviceTopic('spent 450 on swiggy')).toBeNull(); expect(adviceTopic('hello')).toBeNull(); });
  it('knows a question from a command', () => { expect(isQuestion('do i pay advance tax')).toBe(true); expect(isQuestion('paid 5000 advance tax')).toBe(false); });
});

describe('tax answers', () => {
  it('compares regimes from the typed salary', () => {
    const r = ans(taxAnswer('regime', 'old or new regime on 3 lakh?', ctx()));
    expect(r.kind).toBe('answer'); expect(r.advisor).toBe('ca');
    expect(r.card.cols).toHaveLength(2); expect(r.card.note).toMatch(/Confirm with your CA/);
  });
  it('asks for the salary when none is known', () => {
    expect(taxAnswer('regime', 'which regime is better?', ctx())).toMatchObject({ kind: 'clarify', missing: 'amount' });
  });
  it('a fill answer completes it', () => {
    expect(taxAnswer('regime', 'which regime is better?', ctx({ fillAmount: 300000 }))).toMatchObject({ kind: 'answer' });
  });
  it('withholds numbers when the rules are not reviewed', () => {
    const r = ans(taxAnswer('regime', 'old or new regime on 14 lakh', ctx({ rules: null, gate: 'unreviewed' })));
    expect(r.card.big).toBe('Not yet'); expect(JSON.stringify(r)).not.toMatch(/₹\d/);
  });
  it('advance tax: needed above the minimum, not below', () => {
    expect(ans(taxAnswer('advance', 'do I need advance tax? profit 5 lakh', ctx({ filing: 'self' }))).card.big).toBe('Yes, plan for it');
    expect(ans(taxAnswer('advance', 'advance tax? profit 1.2 lakh', ctx({ filing: 'self' }))).card.big).toBe('Not needed');
  });
  it('laptop is a capital item with a depreciation rate', () => {
    const r = ans(taxAnswer('expense', 'can i claim a laptop of 90000 for the business', ctx({ filing: 'business' })));
    expect(r.card.rows.map((x) => x.k)).toContain('Depreciation rate'); expect(r.card.big).toBe('Computer or laptop');
  });
});

describe('portfolio answer', () => {
  const h = (assetClass: string, value: number) => ({ name: assetClass, type: 'fund', value, assetClass });
  it('shows split and drift against the target', () => {
    const r = ans(portfolioAnswer(facts({ holdings: [h('equity', 80), h('debt', 20)] as never }), IN, 'INR'));
    expect(r.advisor).toBe('cfa'); expect(r.card.big).toBe('80% equity'); expect(r.card.rows.map((x) => x.k)).toContain('Drift from target');
  });
  it('no holdings is a plain message', () => {
    expect(ans(portfolioAnswer(facts(), IN, 'INR')).card.big).toBe('No holdings yet');
  });
});

describe('documents', () => {
  const bill = 'BigBasket Supermart\nInvoice No 123\nDate 21/12/2026\nGroceries 2229.00\nCGST 55.50\nSGST 55.50\nGrand Total 2340.00';
  it('reads a bill', () => {
    const r = billAction(bill, now, 'INR');
    expect(r).toMatchObject({ kind: 'action', action: { type: 'add_transaction', data: { amount: 2340, merchant: 'Bigbasket Supermart', category: 'Food', date: '2026-12-21', note: 'GST 111' } } });
  });
  it('retakes instead of guessing', () => {
    expect(billAction('smudged\n8 4 1', now, 'INR')).toMatchObject({ kind: 'retake' });
    expect(billAction('', now, 'INR')).toMatchObject({ kind: 'retake' });
  });
  it('reads a Form 16 and compares with TDS', () => {
    const r = taxDocAnswer('Gross Salary 300000\nTotal tax deducted 20000', FIXTURE_RULES, '', now, 'INR');
    expect(r).toMatchObject({ kind: 'answer' });
  });
  it('Form 16 with no figures is a retake', () => { expect(taxDocAnswer('hello', FIXTURE_RULES, '', now, 'INR')).toMatchObject({ kind: 'retake' }); });
  it('reads holdings but imports nothing', () => {
    const r = holdingsAnswer('HDFC Bank 42 68400\nNifty 50 Index Fund 112000 112000\nLiquid Debt Fund 10 20000', 'INR');
    expect(r).toMatchObject({ kind: 'answer', card: { big: '3 holdings' } });
    expect(holdingsAnswer('nothing here', 'INR')).toMatchObject({ kind: 'retake' });
  });
});
