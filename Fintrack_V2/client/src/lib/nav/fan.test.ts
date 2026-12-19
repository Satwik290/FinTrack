import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fanPositions } from './fan.ts';

test('three buttons: middle straight up, outer two mirror each other, all above the plus', () => {
  const p = fanPositions(3, 110, 140);
  assert.equal(p.length, 3);
  assert.equal(Math.round(p[1].x), 0);
  assert.ok(p.every((q) => q.y < 0));
  assert.equal(Math.round(p[0].x), -Math.round(p[2].x));
});

test('six buttons at 320px never leave the screen', () => {
  const p = fanPositions(6, 100, 130);
  assert.equal(p.length, 6);
  assert.ok(p.every((q) => Math.abs(q.x) <= 130));
});

test('one button goes straight up; none gives nothing', () => {
  assert.deepEqual(fanPositions(1, 100, 130), [{ x: 0, y: -100 }]);
  assert.deepEqual(fanPositions(0, 100, 130), []);
});
