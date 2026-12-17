import { test } from 'node:test';
import assert from 'node:assert/strict';
import { periodTotals, budgetUsedPct, monthAggs, inRange, type Txn } from './period.ts';
import { monthCalendar, dotSize, weekendPattern } from './calendar.ts';
import { spendShares, packPebbles } from './pebbles.ts';

const now = new Date(2026, 11, 16);
const tx = (date: string, type: Txn['type'], amount: number, category = 'Food'): Txn => ({ date, type, amount, category });

test('periodTotals: empty gives zeros, never NaN', () => {
  assert.deepEqual(periodTotals([], '1M', now), {
    income: 0, expense: 0, net: 0, savingsRate: 0, prevIncome: 0, prevExpense: 0,
  });
});

test('periodTotals: current vs previous window', () => {
  const t = periodTotals(
    [tx('2026-12-10', 'income', 10000, 'Salary'), tx('2026-12-11', 'expense', 966), tx('2026-11-01', 'income', 9500, 'Salary')],
    '1M',
    now,
  );
  assert.equal(t.income, 10000);
  assert.equal(t.expense, 966);
  assert.equal(t.prevIncome, 9500);
  assert.equal(Math.round(t.savingsRate * 10) / 10, 90.3);
});

test('periodTotals: ALL has no previous window', () => {
  const t = periodTotals([tx('2020-01-01', 'income', 100), tx('2026-12-01', 'income', 100)], 'ALL', now);
  assert.equal(t.income, 200);
  assert.equal(t.prevIncome, 0);
});

test('inRange keeps the last N days (exclusive cutoff) and ALL keeps everything', () => {
  const t = [tx('2026-12-16', 'expense', 1), tx('2026-11-17', 'expense', 2), tx('2026-11-16', 'expense', 3), tx('2025-01-01', 'expense', 4)];
  assert.deepEqual(inRange(t, '1M', now).map((x) => x.amount), [1, 2]);
  assert.deepEqual(inRange(t, 'ALL', now).map((x) => x.amount), [1, 2, 3, 4]);
});

test('budgetUsedPct', () => {
  assert.equal(budgetUsedPct([], 500), null);
  assert.equal(budgetUsedPct([5000, 5000], 966), 9.66);
});

test('monthAggs groups by month with income and category spend', () => {
  assert.deepEqual(
    monthAggs([tx('2026-11-03', 'expense', 50, 'Food'), tx('2026-11-05', 'income', 900, 'Salary'), tx('2026-10-01', 'expense', 20, 'Travel')]),
    [
      { key: '2026-10', income: 0, byCategory: { Travel: 20 } },
      { key: '2026-11', income: 900, byCategory: { Food: 50 } },
    ],
  );
});

test('monthCalendar: Monday-first, Feb 2026 starts on Sunday, today flagged', () => {
  const feb = monthCalendar([], new Date(2026, 1, 28));
  assert.equal(feb.filter((c) => c === null).length, 6);
  assert.equal(feb.length, 6 + 28);
  assert.equal(feb.at(-1)!.today, true);
  assert.equal(feb[6]!.weekend, true); // Sun 1 Feb
});

test('monthCalendar: full ISO date uses its YYYY-MM-DD prefix', () => {
  const mar = monthCalendar([tx('2026-03-31T18:30:00.000Z', 'expense', 100)], new Date(2026, 2, 31));
  assert.equal(mar.at(-1)!.spend, 100);
  const dec = monthCalendar([], now);
  assert.equal(dec.find((c) => c?.day === 20)!.future, true);
});

test('dotSize scale', () => {
  assert.equal(dotSize(0, 0), 3);
  assert.equal(dotSize(100, 100), 18);
  assert.equal(dotSize(0, 100), 3);
});

test('weekendPattern needs 7 days of spend', () => {
  assert.equal(weekendPattern([], now), null);
});

test('weekendPattern finds weekend-heavy spending', () => {
  // Dec 2026: Mon 7 .. Sun 13. Weekdays 100 each, weekend 300 each.
  const txns = [7, 8, 9, 10, 11].map((d) => tx(`2026-12-${String(d).padStart(2, '0')}`, 'expense', 100))
    .concat([12, 13].map((d) => tx(`2026-12-${d}`, 'expense', 300)));
  assert.equal(weekendPattern(txns, now), 'Weekends cost you 3.0× weekdays.');
});

test('spendShares: empty, and top 5 + Other summing to 1', () => {
  assert.deepEqual(spendShares([]), []);
  const sh = spendShares(['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((c, i) => tx('2026-12-01', 'expense', 10 * (i + 1), c)));
  assert.equal(sh.length, 6);
  assert.equal(sh[0].category, 'G');
  assert.equal(sh.at(-1)!.category, 'Other');
  assert.equal(Math.round(sh.reduce((s, x) => s + x.share, 0) * 1000), 1000);
});

test('packPebbles: inside bounds and no overlap', () => {
  const sh = spendShares(['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((c, i) => tx('2026-12-01', 'expense', 10 * (i + 1), c)));
  const pb = packPebbles(sh, 260, 150);
  assert.equal(pb.length, sh.length);
  for (const a of pb) {
    assert.ok(a.x - a.r >= -0.01 && a.x + a.r <= 260.01 && a.y - a.r >= -0.01 && a.y + a.r <= 150.01, `out of bounds ${a.category}`);
    for (const b of pb) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r - 0.5, `overlap ${a.category}/${b.category}`);
  }
  assert.ok(Math.max(...pb.map((p) => p.r)) <= 0.36 * 150 + 0.01);
});
