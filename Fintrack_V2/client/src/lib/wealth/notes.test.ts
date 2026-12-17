/* eslint-disable @typescript-eslint/no-explicit-any */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chartNotes } from './notes.ts';

const from = new Date('2026-01-01'), to = new Date('2026-12-17');
const s: any = {
  liabilities: [{ loanName: 'Car loan', totalPrincipalInCents: 80000000, createdAt: '2026-03-10' }, { loanName: 'Old', totalPrincipalInCents: 9e9, createdAt: '2020-01-01' }],
  assets: [{ name: 'Gold', currentValueInCents: 100000, createdAt: '2026-05-01' }],
  mfHoldings: [{ schemeName: 'Parag Parikh Flexi Cap', investedAmount: 50000, investedAt: '2026-08-01' }, { schemeName: 'Undated Fund', investedAmount: 99999999 }],
};
test('notes: window, labels, order, tone', () => {
  const n = chartNotes(s, from, to);
  assert.deepEqual(n.map((x) => x.label), ['Car loan taken', 'Added Gold', 'Bought Parag Parikh']);
  assert.deepEqual(n.map((x) => x.n), [1, 2, 3]);
  assert.equal(n[0].tone, 'spot');
  assert.equal(n[0].amount, 800000);
  assert.equal(n[1].tone, 'ink');
});
test('notes: at most 3, largest kept', () => {
  const many = { ...s, assets: [1, 2, 3].map((i) => ({ name: 'A' + i, currentValueInCents: i * 1e9, createdAt: '2026-06-0' + i })) };
  const n = chartNotes(many, from, to);
  assert.equal(n.length, 3);
  assert.ok(!n.some((x) => x.label === 'Car loan taken'));
});
