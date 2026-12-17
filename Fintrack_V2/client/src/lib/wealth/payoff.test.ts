import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthsToClear, addMonths, extraSteps } from './payoff.ts';

test('base plan', () => {
  const r = monthsToClear(640000, 9.1, 16600)!;
  assert.equal(r.months, 46);
  assert.equal(Math.round(r.interest), 119910);
});
test('with extra', () => {
  const r = monthsToClear(640000, 9.1, 16600, 3000)!;
  assert.equal(r.months, 38);
  assert.equal(Math.round(r.interest), 98157);
});
test('zero rate', () => assert.deepEqual(monthsToClear(1200, 0, 100), { months: 12, interest: 0 }));
test('payment below interest', () => assert.equal(monthsToClear(100000, 12, 1000), null));
test('no emi', () => assert.equal(monthsToClear(5000, 9, 0), null));
test('addMonths', () => assert.equal(addMonths(new Date(2026, 11, 17), 2).getMonth(), 1));
test('extraSteps', () => {
  const s = extraSteps(16600);
  assert.equal(s[0], 0);
  assert.ok(s[s.length - 1] <= 8300 && s.length <= 11);
  assert.ok(s.every((v) => v % 1000 === 0));
  assert.ok(extraSteps(5000).every((v) => v % 100 === 0));
  assert.ok(extraSteps(500).every((v) => v % 10 === 0));
});
