import { parseCommand } from './parser';

// Tuesday 22 Dec 2026, local time.
const now = new Date(2026, 11, 22, 10, 0, 0);
const p = (text: string, extra = {}) => parseCommand(text, { now, ...extra });

// [sentence, type, expected data subset]
const actions: [string, string, Record<string, unknown>][] = [
  ['spent 450 on swiggy yesterday', 'add_transaction', { amount: 450, category: 'Food', merchant: 'Swiggy', type: 'expense', date: '2026-12-21' }],
  ['paid 1200 for electricity bill', 'add_transaction', { amount: 1200, category: 'Utilities', type: 'expense', date: '2026-12-22' }],
  ['spent 2k on uber', 'add_transaction', { amount: 2000, category: 'Transport', merchant: 'Uber' }],
  ['spent 1.5 lakh on amazon', 'add_transaction', { amount: 150000, category: 'Shopping' }],
  ['spent $20 on netflix', 'add_transaction', { amount: 20, category: 'Entertainment' }],
  ['bought groceries for ₹3,200', 'add_transaction', { amount: 3200, category: 'Food' }],
  ['ordered pizza for 600 today', 'add_transaction', { amount: 600, category: 'Food', date: '2026-12-22' }],
  ['spent 300 on zomato last friday', 'add_transaction', { amount: 300, date: '2026-12-18' }],
  ['spent 80 on coffee 3 days ago', 'add_transaction', { amount: 80, date: '2026-12-19' }],
  ['spent 90 on metro day before yesterday', 'add_transaction', { amount: 90, date: '2026-12-20' }],
  ['spent 500 on petrol on 12 dec', 'add_transaction', { amount: 500, category: 'Transport', date: '2026-12-12' }],
  ['spent 500 on petrol on 2026-11-05', 'add_transaction', { amount: 500, date: '2026-11-05' }],
  ['hey copilot, can you please add 700 spent on myntra', 'add_transaction', { amount: 700, category: 'Shopping' }],
  ['got 50000 salary', 'add_transaction', { amount: 50000, type: 'income', category: 'Salary' }],
  ['received 2.5k from rahul', 'add_transaction', { amount: 2500, type: 'income', merchant: 'Rahul', category: 'Income' }],
  ['earned 1 crore freelance', 'add_transaction', { amount: 10000000, type: 'income', category: 'Freelance' }],
  ['spent 40 € on starbucks', 'add_transaction', { amount: 40, category: 'Food' }],
  ['set food budget to 8000', 'set_budget', { category: 'Food', limit: 8000, period: 'monthly' }],
  ['budget 5k for travel monthly', 'set_budget', { category: 'Travel', limit: 5000, period: 'monthly' }],
  ['set a yearly budget of 1 lakh for shopping', 'set_budget', { category: 'Shopping', limit: 100000, period: 'yearly' }],
  ['limit transport to 3000', 'set_budget', { category: 'Transport', limit: 3000 }],
  ['save 3 lakh for emergency fund by december 2027', 'create_goal', { title: 'Emergency Fund', target: 300000, deadline: '2027-12-31T00:00:00.000Z' }],
  ['new goal: laptop 80000 by march 2027', 'create_goal', { title: 'Laptop', target: 80000, deadline: '2027-03-31T00:00:00.000Z' }],
  ['save 10k for trip in 6 months', 'create_goal', { title: 'Trip', target: 10000, deadline: '2027-06-22T00:00:00.000Z' }],
  ['saving 2 million for house by 2030', 'create_goal', { title: 'House', target: 2000000, deadline: '2030-12-31T00:00:00.000Z' }],
];

describe('parseCommand: actions', () => {
  it.each(actions)('%s', (text, type, data) => {
    const r = p(text);
    expect(r.kind).toBe('action');
    if (r.kind !== 'action') return;
    expect(r.action.type).toBe(type);
    expect(r.action.data).toMatchObject(data);
    expect(r.steps.length).toBeGreaterThan(1);
    expect(r.reply).toBeTruthy();
  });

  it('captures the currency but never converts', () => {
    const r = p('spent $20 on netflix');
    if (r.kind !== 'action') throw new Error('expected action');
    expect(r.action.currency).toBe('USD');
    expect(r.action.data).toMatchObject({ amount: 20 });
  });
});

describe('parseCommand: clarify', () => {
  it('asks for the amount', () => {
    const r = p('spent on swiggy');
    expect(r).toMatchObject({ kind: 'clarify', missing: 'amount' });
  });
  it('asks for the category and offers the user categories', () => {
    const r = p('spent 450 on blorgo', { categories: ['Food', 'Fun'] });
    expect(r).toMatchObject({ kind: 'clarify', missing: 'category' });
    if (r.kind === 'clarify') expect(r.options?.map((o) => o.value)).toEqual(['Food', 'Fun']);
  });
  it('asks for the goal deadline', () => {
    expect(p('save 3 lakh for emergency fund')).toMatchObject({ kind: 'clarify', missing: 'deadline' });
  });
  it('asks for the budget amount', () => {
    expect(p('set food budget')).toMatchObject({ kind: 'clarify', missing: 'amount' });
  });
  it('fill completes a clarified command', () => {
    const r = p('spent 450 on blorgo', { fill: { category: 'Food' } });
    expect(r).toMatchObject({ kind: 'action' });
  });
  it('fill supplies a missing amount', () => {
    const r = p('spent on swiggy', { fill: { amount: 120 } });
    expect(r).toMatchObject({ kind: 'action', action: { data: { amount: 120, category: 'Food' } } });
  });
});

describe('parseCommand: rejections and none', () => {
  it('rejects a future transaction date', () => {
    expect(p('spent 100 on swiggy 25 dec')).toMatchObject({ kind: 'clarify', missing: 'date' });
    expect(p('spent 100 on swiggy 2027-01-05')).toMatchObject({ kind: 'clarify', missing: 'date' });
  });
  it('rejects a past goal deadline', () => {
    expect(p('save 1000 for bike by march 2020')).toMatchObject({ kind: 'clarify', missing: 'deadline' });
  });
  it.each(['how is my net worth', 'what is my savings rate?', 'hello', ''])('falls through: %s', (t) => {
    expect(p(t)).toEqual({ kind: 'none' });
  });
  it('does not read 450 as 4.5 lakh', () => {
    const r = p('spent 450 on swiggy');
    if (r.kind !== 'action') throw new Error('expected action');
    expect(r.action.data).toMatchObject({ amount: 450 });
  });
});
