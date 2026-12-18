import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchTxns } from './search.ts';
import type { LedgerTxn } from './days.ts';

const rows: LedgerTxn[] = [
  { id: '1', date: '2026-12-01', type: 'expense', amount: 879, category: 'Transport', merchant: 'Uber' },
  { id: '2', date: '2026-12-02', type: 'expense', amount: 1200, category: 'Health', merchant: 'Apollo', note: 'Prescription refill' },
  { id: '3', date: '2026-12-03', type: 'expense', amount: 45, category: 'Food', merchant: 'Cafe' },
];
const ids = (q: string) => searchTxns(rows, q).map((r) => r.id);

test('matches merchant, category and note, ignoring case', () => {
  assert.deepEqual(ids('uber'), ['1']);
  assert.deepEqual(ids('HEALTH'), ['2']);
  assert.deepEqual(ids('prescr'), ['2']);
});
test('money-shaped queries match amounts', () => {
  assert.deepEqual(ids('879'), ['1']);
  assert.deepEqual(ids('₹879'), ['1']);
  assert.deepEqual(ids('1,200'), ['2']);
  assert.deepEqual(ids('1200.00'), ['2']);
  assert.deepEqual(ids('12'), ['2']);
});
test('symbols never throw and an empty query returns everything', () => {
  assert.deepEqual(ids('c++'), []);
  assert.deepEqual(ids('('), []);
  assert.equal(ids('   ').length, 3);
});
