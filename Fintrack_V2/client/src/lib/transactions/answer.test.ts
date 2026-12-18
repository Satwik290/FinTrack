import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answer, heavyDays } from './answer.ts';
import type { LedgerTxn } from './days.ts';

const now = new Date(2026, 11, 17);
const t = (id: string, merchant: string, date: string, type: 'income' | 'expense', amount: number, category = 'Transport'): LedgerTxn => ({ id, merchant, date, type, amount, category });
const fixture = [
  t('1', 'Uber', '2026-12-17', 'expense', 731),
  t('2', 'Uber', '2026-12-13', 'expense', 731),
  t('3', 'Uber', '2026-09-10', 'expense', 600),
  t('4', 'Salary', '2026-12-01', 'income', 118000, 'Salary'),
  t('5', 'Cafe', '2026-12-05', 'expense', 300, 'Food'),
  t('6', 'Mall', '2026-12-06', 'expense', 2000, 'Shopping'),
];

test('answer totals matches in range; months are the last 6 calendar months at any date', () => {
  const a = answer(fixture, '1M', 'uber', now);
  assert.equal(a.kind, 'spent');
  assert.equal(a.count, 2);
  assert.equal(a.total, 1462);
  assert.equal(a.avg, 731);
  assert.deepEqual(a.months.map((m) => m.key), ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
  assert.equal(a.months.at(-1)!.total, 1462);
  assert.equal(a.months[2].total, 600);
});
test('income-only matches answer as earned', () => {
  const a = answer(fixture, '1M', 'salary', now);
  assert.equal(a.kind, 'earned');
  assert.equal(a.total, 118000);
  assert.equal(a.count, 1);
});
test('no query summarises the range with its top category', () => {
  const a = answer(fixture, '1M', '', now);
  assert.equal(a.topCategory, 'Shopping');
  assert.equal(a.total, 731 + 731 + 300 + 2000);
});
test('no matches is all zeros, no NaN', () => {
  const a = answer(fixture, '1M', 'zzz', now);
  assert.deepEqual([a.total, a.count, a.avg, a.topCategory], [0, 0, 0, null]);
});
test('heavyDays: top 10% and at least 3x the median', () => {
  const nine = [...Array(9)].map((_, i) => ({ key: `d${i}`, spend: 100 }));
  assert.deepEqual([...heavyDays([...nine, { key: 'big', spend: 1000 }])], ['big']);
  assert.equal(heavyDays([{ key: 'a', spend: 100 }, { key: 'b', spend: 120 }, { key: 'c', spend: 130 }]).size, 0);
  assert.equal(heavyDays([{ key: 'a', spend: 0 }, { key: 'b', spend: 0 }]).size, 0);
});
