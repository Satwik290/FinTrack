import test from 'node:test';
import assert from 'node:assert/strict';
import { txnSchema } from './schema.ts';

const base = { type: 'expense', amount: 5, category: 'Food', merchant: 'x', date: '2026-12-01' };

test('a saved row with stream null still validates (editing must not silently fail)', () => {
  assert.equal(txnSchema.safeParse({ ...base, stream: null }).success, true);
});
test('empty stream becomes undefined', () => {
  assert.equal(txnSchema.parse({ ...base, stream: '' }).stream, undefined);
});
