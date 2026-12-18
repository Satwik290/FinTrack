import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate, pmt, fv, monthlyFor } from './math.ts';
import type { InputDef } from './types.ts';

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) <= 0.01, `${a} vs ${b}`);

test('pmt', () => {
  near(pmt(100000, 12, 12), 8884.88);
  assert.equal(pmt(1200, 0, 12), 100);
});

test('fv', () => {
  near(fv(1000, 12, 12), 12682.5);
  assert.equal(fv(1000, 0, 12), 12000);
  near(fv(0, 12, 12, 1000), 1126.83);
});

test('monthlyFor', () => {
  assert.equal(monthlyFor(12000, 0, 12), 1000);
  assert.equal(monthlyFor(100, 5, 12, 5000), 0);
});

test('validate', () => {
  const defs: InputDef[] = [{ key: 'a', label: 'Amount', kind: 'money', default: 5, min: 1, max: 10 }];
  assert.equal(validate(defs, { a: 5 }), null);
  for (const bad of [NaN, Infinity, 0, 11]) {
    assert.match(validate(defs, { a: bad }) ?? '', /Amount/);
  }
});
