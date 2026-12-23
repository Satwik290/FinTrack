import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupOf, groupRows } from './groups.ts';
import type { Row } from './rows.ts';

const row = (kind: Row['kind'], sub: string, value = 1, name = 'x') => ({ kind, sub, value, name }) as Row;

test('each holding lands in one group', () => {
  assert.equal(groupOf(row('home', 'Property')), 'property');
  assert.equal(groupOf(row('home', 'Fixed Deposit')), 'cash');
  assert.equal(groupOf(row('home', 'Gold')), 'cash');
  assert.equal(groupOf(row('home', 'Other', 1, 'HDFC savings')), 'cash');
  assert.equal(groupOf(row('home', 'Vehicle')), 'other');
  assert.equal(groupOf(row('stock', '')), 'shares');
  assert.equal(groupOf(row('crypto', '')), 'shares');
  assert.equal(groupOf(row('fund', '')), 'funds');
});
test('groups are largest first, without empty ones, and add to 100', () => {
  const g = groupRows([row('fund', '', 25), row('home', 'Property', 60), row('stock', '', 10), row('crypto', '', 5)]);
  assert.deepEqual(g.map((x) => [x.group, x.value]), [['property', 60], ['funds', 25], ['shares', 15]]);
  assert.equal(g.reduce((s, x) => s + x.pct, 0), 100);
});
test('nothing owned, or only zero values, gives no groups', () => {
  assert.deepEqual(groupRows([]), []);
  assert.deepEqual(groupRows([row('fund', '', 0)]), []);
});
