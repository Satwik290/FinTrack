import { test } from 'node:test';
import assert from 'node:assert/strict';
import { averageMonthlyExpense } from './prefillData.ts';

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
