import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyFilters, categoriesByUse } from './filters.ts';
import type { LedgerTxn } from './days.ts';

const now = new Date(2026, 11, 17);
const t = (id: string, date: string, type: 'income' | 'expense', amount: number, category: string): LedgerTxn => ({ id, date, type, amount, category, merchant: id });
const rows = [
  t('a', '2026-12-10', 'expense', 10, 'Food'),
  t('b', '2026-11-20', 'expense', 10, 'Food'),
  t('c', '2026-12-11', 'expense', 10, 'Travel'),
  t('d', '2026-12-01', 'income', 100, 'Salary'),
  t('e', '2026-06-01', 'expense', 10, 'Food'),
];

test('applyFilters combines range, kind and category', () => {
  const ids = (f: Parameters<typeof applyFilters>[1]) => applyFilters(rows, f).map((r) => r.id);
  assert.deepEqual(ids({ range: '3M', kind: 'expense', category: 'Food', now }), ['a', 'b']);
  assert.deepEqual(ids({ range: '1M', kind: 'all', category: null, now }), ['a', 'b', 'c', 'd']);
  assert.deepEqual(ids({ range: 'ALL', kind: 'income', category: null, now }), ['d']);
});
test('categoriesByUse orders by count then name', () => {
  assert.deepEqual(categoriesByUse(rows), ['Food', 'Salary', 'Travel']);
});
