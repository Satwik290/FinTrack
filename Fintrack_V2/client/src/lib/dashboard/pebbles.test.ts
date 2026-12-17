import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spendShares } from './pebbles.ts';

test('a real "Other" category merges into the rollup instead of making a second "Other"', () => {
  const cats = { Other: 500, Food: 400, Rent: 300, Bills: 200, Travel: 150, Health: 100, Gifts: 50 };
  const txns = Object.entries(cats).map(([category, amount], i) => ({ id: String(i), type: 'expense', category, amount, date: '2026-12-01' }));
  const s = spendShares(txns as never);
  const names = s.map((x) => x.category);
  assert.equal(new Set(names).size, names.length);
  assert.equal(s.find((x) => x.category === 'Other')?.amount, 550);
  assert.equal(s.reduce((t, x) => t + x.amount, 0), 1700);
});
