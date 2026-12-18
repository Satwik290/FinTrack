import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isoInMonths } from './dates.ts';

test('isoInMonths clamps to month end and formats locally', () => {
  assert.equal(isoInMonths(1, new Date(2027, 0, 31)), '2027-02-28');
  assert.equal(isoInMonths(1, new Date(2028, 0, 31)), '2028-02-29');
  assert.equal(isoInMonths(12, new Date(2028, 1, 29)), '2029-02-28');
  assert.equal(isoInMonths(2, new Date(2026, 11, 15)), '2027-02-15');
  assert.equal(isoInMonths(0, new Date(2026, 0, 1, 23, 59)), '2026-01-01');
  assert.match(isoInMonths(5), /^\d{4}-\d{2}-\d{2}$/);
});
