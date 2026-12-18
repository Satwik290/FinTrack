import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loanEmi } from './loan-emi.ts';
import { mortgage } from './mortgage.ts';

const near = (a: number | undefined, b: number, eps = 0.01) =>
  assert.ok(a !== undefined && Math.abs(a - b) < eps, `${a} !~ ${b}`);
const row = (r: { rows: { label: string; value: number }[] }, re: RegExp) =>
  r.rows.find((x) => re.test(x.label))?.value;

test('loan emi headline and interest', () => {
  const r = loanEmi.compute({ principal: 100000, ratePct: 12, years: 1 });
  near(r.headline?.value, 8884.88);
  near(row(r, /interest/i), 6618.55, 0.05);
  assert.deepEqual(r.seriesKeys, ['balance']);
  assert.ok(r.series && r.series.length > 0);
});

test('loan emi zero rate', () => {
  const r = loanEmi.compute({ principal: 100000, ratePct: 0, years: 1 });
  near(r.headline?.value, 100000 / 12, 1e-6);
  assert.equal(row(r, /interest/i), 0);
});

test('loan emi invalid input', () => {
  const r = loanEmi.compute({ principal: 100000, ratePct: 12, years: 0 });
  assert.ok(r.message);
  assert.equal(r.headline, undefined);
});

test('mortgage extra payment', () => {
  const base = { principal: 200000, ratePct: 7, years: 20 };
  const a = mortgage.compute({ ...base, extra: 0 });
  assert.equal(row(a, /months saved/i), 0);
  assert.equal(row(a, /interest saved/i), 0);
  const b = mortgage.compute({ ...base, extra: 500 });
  assert.ok((row(b, /months saved/i) ?? 0) > 0);
  assert.ok((row(b, /interest saved/i) ?? 0) > 0);
  assert.ok(mortgage.compute({ ...base, extra: -1 }).message);
});

test('prefill picks largest balance', () => {
  const d = {
    liabilities: [
      { name: 'a', balance: 5000, ratePct: 9 },
      { name: 'b', balance: 9000, ratePct: 11 },
    ],
    goals: [],
  };
  assert.deepEqual(loanEmi.prefill?.(d), { principal: 9000, ratePct: 11 });
  assert.deepEqual(mortgage.prefill?.(d), { principal: 9000, ratePct: 11 });
  assert.deepEqual(loanEmi.prefill?.({ liabilities: [], goals: [] }), {});
});

test('prefill ignores liabilities that would fail validation', () => {
  const d = { goals: [], liabilities: [
    { name: 'dust', balance: 0.5, ratePct: 5 },
    { name: 'crazy', balance: 9000, ratePct: 75 },
    { name: 'ok', balance: 400, ratePct: 7 },
  ] };
  assert.deepEqual(loanEmi.prefill?.(d), { principal: 400, ratePct: 7 });
  assert.deepEqual(mortgage.prefill?.(d), { principal: 400, ratePct: 7 });
  assert.deepEqual(loanEmi.prefill?.({ goals: [], liabilities: [d.liabilities[0]] }), {});
});
