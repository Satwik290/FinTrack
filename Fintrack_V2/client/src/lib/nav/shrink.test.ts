import { test } from 'node:test';
import assert from 'node:assert/strict';
import { desktopShrunk } from './shrink.ts';

test('desktop bar shrinks past 24px and expands under 8px, with hysteresis between', () => {
  assert.equal(desktopShrunk(false, 20), false);
  assert.equal(desktopShrunk(false, 25), true);
  assert.equal(desktopShrunk(true, 10), true);
  assert.equal(desktopShrunk(true, 7), false);
  assert.equal(desktopShrunk(true, 0), false);
});
