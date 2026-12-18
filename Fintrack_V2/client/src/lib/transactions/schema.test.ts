import { test } from 'node:test';
import assert from 'node:assert/strict';
import { txnSchema } from './schema.ts';

const ok = { type: 'expense', amount: '12.50', category: 'Food', merchant: 'Cafe', date: '2026-12-17' };
const msgs = (v: unknown) => {
  const r = txnSchema.safeParse(v);
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

test('amount is coerced from text', () => {
  const r = txnSchema.safeParse(ok);
  assert.ok(r.success);
  assert.equal(r.data.amount, 12.5);
});
test('zero and empty amounts are rejected', () => {
  assert.deepEqual(msgs({ ...ok, amount: 0 }), ['Amount must be positive']);
  assert.deepEqual(msgs({ ...ok, amount: '' }), ['Amount must be positive']);
});
test('date must be YYYY-MM-DD', () => {
  assert.equal(msgs({ ...ok, date: '2026-12-1' }).length, 1);
});
test('merchant is required, even as spaces', () => {
  assert.deepEqual(msgs({ ...ok, merchant: '   ' }), ['Merchant is required']);
  assert.deepEqual(msgs({ ...ok, merchant: undefined }).length, 1);
});
