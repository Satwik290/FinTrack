import { test } from 'node:test';
import assert from 'node:assert/strict';
import { riverAnchors, riverPath } from './river.ts';

test('widths use square-root scaling between min and max', () => {
  const a = riverAnchors([{ y: 0, spend: 100 }, { y: 50, spend: 25 }, { y: 90, spend: 0 }], { minW: 6, maxW: 44 });
  assert.deepEqual(a.map((x) => x.w), [44, 25, 6]);
});
test('zero spend everywhere gives minimum widths, never NaN', () => {
  assert.deepEqual(riverAnchors([{ y: 0, spend: 0 }, { y: 40, spend: 0 }], { minW: 6, maxW: 44 }).map((a) => a.w), [6, 6]);
});
test('path is closed, symmetric about cx, and finite', () => {
  const d = riverPath([{ y: 20, w: 10 }, { y: 100, w: 40 }], 36, 140);
  assert.ok(d.startsWith('M 41 0'));
  assert.ok(d.includes(' 56 100'));
  assert.ok(d.includes(' 16 100'));
  assert.ok(d.trim().endsWith('Z'));
  assert.ok(!/NaN|Infinity/.test(d));
});
test('one anchor is a valid capsule; none is empty', () => {
  assert.ok(!/NaN/.test(riverPath([{ y: 10, w: 6 }], 26, 60)));
  assert.equal(riverPath([], 26, 60), '');
});
