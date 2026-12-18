import { test } from 'node:test';
import assert from 'node:assert/strict';
import { debtPayoff } from './debt-payoff.ts';
import { netWorth } from './net-worth.ts';

const NEVER = 'Payments do not cover the interest, so this never pays off.';
const base = { d1Balance: 0, d1Rate: 0, d1Min: 0, d2Balance: 0, d2Rate: 0, d2Min: 0, d3Balance: 0, d3Rate: 0, d3Min: 0, extra: 0 };
const row = (r: ReturnType<typeof debtPayoff.compute>, label: string) => r.rows.find((x) => x.label === label)!.value;

test('single debt clears in 11 months with either method', () => {
  const r = debtPayoff.compute({ ...base, d1Balance: 1000, d1Rate: 12, d1Min: 100 });
  assert.equal(r.message, undefined);
  assert.equal(row(r, 'Avalanche months'), 11);
  assert.equal(row(r, 'Snowball months'), 11);
  assert.equal(r.headline!.value, 0);
});

test('minimum below monthly interest never pays off, promptly', () => {
  const r = debtPayoff.compute({ ...base, d1Balance: 1000, d1Rate: 12, d1Min: 5 });
  assert.equal(r.message, 'Debt 1: the minimum payment does not cover its monthly interest. Enter the real minimum.');
  assert.match(debtPayoff.compute({ ...base, d1Balance: 1000, d1Rate: 12 }).message!, /^Debt 1:/);
});

test('names the slot whose minimum is below its interest', () => {
  const r = debtPayoff.compute({ ...base, d1Balance: 100, d1Rate: 12, d1Min: 11, d2Balance: 1e6, d2Rate: 12, d2Min: 10 });
  assert.match(r.message!, /^Debt 2:/);
});

test('generic message when minimums cover interest but the cap is hit', () => {
  // interest 1000 per month, payment 1000.01: balance shrinks by a cent a month, beyond 1200 months.
  const r = debtPayoff.compute({ ...base, d1Balance: 120000, d1Rate: 10, d1Min: 1000.01 });
  assert.equal(r.message, NEVER);
});

test('prefill with no liabilities returns nothing', () => {
  assert.deepEqual(debtPayoff.prefill!({ liabilities: [], goals: [] }), {});
});

test('no used slot returns a message', () => {
  assert.ok(debtPayoff.compute(base).message);
});

test('avalanche interest <= snowball interest with two debts', () => {
  const r = debtPayoff.compute({ ...base, d1Balance: 5000, d1Rate: 24, d1Min: 100, d2Balance: 1000, d2Rate: 5, d2Min: 50, extra: 200 });
  assert.ok(row(r, 'Avalanche interest') <= row(r, 'Snowball interest') + 1e-9);
  assert.ok(r.headline!.value >= 0);
});

test('prefill takes the three largest liabilities', () => {
  const p = debtPayoff.prefill!({
    liabilities: [
      { name: 'a', balance: 100, ratePct: 5 },
      { name: 'b', balance: 900, ratePct: 10, emi: 30 },
      { name: 'c', balance: 500, ratePct: 7, emi: 0 },
      { name: 'd', balance: 300, ratePct: 8, emi: 20 },
    ],
    goals: [],
  });
  assert.deepEqual(p, { d1Balance: 900, d1Rate: 10, d1Min: 30, d2Balance: 500, d2Rate: 7, d3Balance: 300, d3Rate: 8, d3Min: 20 });
  assert.deepEqual(debtPayoff.prefill!({ liabilities: [{ name: 'a', balance: 700, ratePct: 9 }], goals: [] }), {
    d1Balance: 700, d1Rate: 9, d2Balance: 0, d3Balance: 0,
  });
});

test('net worth', () => {
  assert.equal(netWorth.compute({ assets: 500, liabilities: 200 }).headline!.value, 300);
  assert.equal(netWorth.compute({ assets: 100, liabilities: 250 }).headline!.value, -150);
  assert.deepEqual(netWorth.prefill!({ liabilities: [], goals: [], totalAssets: 10, totalLiabilities: -1 }), { assets: 10 });
});
