import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupByDay, dayLabel, type LedgerTxn } from './days.ts';

const now = new Date(2026, 11, 17); // Thursday
const t = (id: string, date: string, type: 'income' | 'expense', amount: number): LedgerTxn => ({ id, date, type, amount, category: 'Food', merchant: id });

test('groups by local day, newest first, with spend and income', () => {
  const d = groupByDay([t('a', '2026-12-01', 'expense', 100), t('b', '2026-12-17', 'expense', 50), t('c', '2026-12-17', 'income', 900), t('d', '2026-12-01', 'expense', 20)]);
  assert.deepEqual(d.map((x) => [x.key, x.spend, x.income, x.txns.map((y) => y.id)]), [
    ['2026-12-17', 50, 900, ['b', 'c']],
    ['2026-12-01', 120, 0, ['a', 'd']],
  ]);
});

test('a full ISO timestamp groups under its calendar date prefix', () => {
  assert.equal(groupByDay([t('a', '2026-12-01T00:00:00.000Z', 'expense', 1)])[0].key, '2026-12-01');
});

test('dayLabel: today, yesterday, this week, older, other year', () => {
  assert.deepEqual(dayLabel('2026-12-17', now, 'en-GB'), { name: 'Today', sub: 'Thu 17 Dec' });
  assert.deepEqual(dayLabel('2026-12-16', now, 'en-GB'), { name: 'Yesterday', sub: 'Wed 16 Dec' });
  assert.deepEqual(dayLabel('2026-12-13', now, 'en-GB'), { name: 'Sunday', sub: '13 Dec' });
  assert.deepEqual(dayLabel('2026-12-01', now, 'en-GB'), { name: 'Tue 1 Dec', sub: '' });
  assert.deepEqual(dayLabel('2025-11-03', now, 'en-GB'), { name: 'Mon, 3 Nov 2025', sub: '' });
});
