import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createScrollLock } from './scrollLock.ts';

test('locks once, unlocks only when the last holder lets go', () => {
  const calls: boolean[] = [];
  const { lock } = createScrollLock((v) => calls.push(v));
  const a = lock();
  const b = lock();
  assert.deepEqual(calls, [true]);
  a();
  assert.deepEqual(calls, [true]);
  b();
  assert.deepEqual(calls, [true, false]);
});

test('releasing the same lock twice does not unlock early', () => {
  const calls: boolean[] = [];
  const { lock } = createScrollLock((v) => calls.push(v));
  const a = lock();
  const b = lock();
  a(); a();
  assert.deepEqual(calls, [true]);
  b();
  assert.deepEqual(calls, [true, false]);
});
