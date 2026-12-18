import { test } from 'node:test';
import assert from 'node:assert/strict';
import { desktopShrunk, phoneBarNext, PHONE_BAR_START } from './shrink.ts';

test('desktop bar shrinks past 24px and expands under 8px, with hysteresis between', () => {
  assert.equal(desktopShrunk(false, 20), false);
  assert.equal(desktopShrunk(false, 25), true);
  assert.equal(desktopShrunk(true, 10), true);
  assert.equal(desktopShrunk(true, 7), false);
  assert.equal(desktopShrunk(true, 0), false);
});

test('phone bar stays expanded near the top', () => {
  assert.deepEqual(phoneBarNext(PHONE_BAR_START, 60), { condensed: false, anchor: 60 });
  assert.deepEqual(phoneBarNext({ condensed: true, anchor: 200 }, 0), { condensed: false, anchor: 0 });
});

test('phone bar condenses after a downward move past 80px', () => {
  const s = phoneBarNext(PHONE_BAR_START, 100);
  assert.deepEqual(s, { condensed: true, anchor: 100 });
});

test('phone bar ignores small wobbles and follows the scroll while condensed', () => {
  let s = phoneBarNext(PHONE_BAR_START, 100);
  s = phoneBarNext(s, 104);
  assert.deepEqual(s, { condensed: true, anchor: 104 });
  s = phoneBarNext(s, 98);
  assert.deepEqual(s, { condensed: true, anchor: 104 });
});

test('phone bar expands after more than 8px of upward travel', () => {
  let s = phoneBarNext(PHONE_BAR_START, 100);
  s = phoneBarNext(s, 104);
  s = phoneBarNext(s, 90);
  assert.deepEqual(s, { condensed: false, anchor: 90 });
  s = phoneBarNext(s, 70);
  assert.deepEqual(s, { condensed: false, anchor: 70 });
});

test('phone bar re-condenses after more than 8px of downward travel from an expanded state', () => {
  let s = phoneBarNext({ condensed: false, anchor: 90 }, 95);
  assert.deepEqual(s, { condensed: false, anchor: 90 });
  s = phoneBarNext(s, 100);
  assert.deepEqual(s, { condensed: true, anchor: 100 });
});
