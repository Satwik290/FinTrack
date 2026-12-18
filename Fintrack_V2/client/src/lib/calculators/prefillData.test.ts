import { test } from 'node:test';
import assert from 'node:assert/strict';
import { averageMonthlyExpense, toPrefillGoals, dateToIso, round2 } from './prefillData.ts';

const now = new Date(2026, 11, 18); // 18 Dec 2026
const tx = (type: 'income' | 'expense', amount: number, y: number, m: number, d = 10) => ({ type, amount, date: new Date(y, m, d).toISOString() });

test('averages the last three full months', () => {
  assert.equal(averageMonthlyExpense([tx('expense', 100, 2026, 8), tx('expense', 200, 2026, 9), tx('expense', 300, 2026, 10)], now), 200);
});
test('no expenses is undefined', () => {
  assert.equal(averageMonthlyExpense([], now), undefined);
  assert.equal(averageMonthlyExpense([tx('income', 900, 2026, 10)], now), undefined);
});
test('income rows are ignored', () => {
  assert.equal(averageMonthlyExpense([tx('expense', 100, 2026, 10), tx('income', 5000, 2026, 10)], now), 100);
});
test('current partial month and older months are excluded', () => {
  assert.equal(averageMonthlyExpense([tx('expense', 100, 2026, 10), tx('expense', 9999, 2026, 11), tx('expense', 9999, 2026, 7)], now), 100);
});
test('a month without expenses does not count in the divisor', () => {
  assert.equal(averageMonthlyExpense([tx('expense', 100, 2026, 8), tx('expense', 300, 2026, 10)], now), 200);
});
test('window crosses a year boundary', () => {
  assert.equal(averageMonthlyExpense([tx('expense', 50, 2025, 11), tx('expense', 150, 2026, 0)], new Date(2026, 1, 5)), 100);
});

test('toPrefillGoals skips goals without a deadline', () => {
  assert.deepEqual(
    toPrefillGoals([
      { title: 'a', target: 10, current: 1, deadline: '2030-01-01T00:00:00.000Z' },
      { title: 'b', target: 10, current: 1, deadline: null },
    ]),
    [{ title: 'a', target: 10, current: 1, deadline: '2030-01-01T00:00:00.000Z' }],
  );
});

test('dateToIso gives a full ISO datetime or undefined', () => {
  assert.equal(dateToIso('2030-03-05'), '2030-03-05T00:00:00.000Z');
  assert.equal(dateToIso(''), undefined);
  assert.equal(dateToIso('nope'), undefined);
});

test('round2 keeps two decimals', () => {
  assert.equal(round2(1234.5678), 1234.57);
  assert.equal(round2(undefined), undefined);
});
