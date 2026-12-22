import test from 'node:test';
import assert from 'node:assert/strict';
import { start, next, undoPath } from './flow.ts';

test('no write before the user confirms', () => {
  let f = start(3, false);
  assert.equal(next(f, { t: 'confirm' }).stage, 'steps'); // too early: ignored
  for (let i = 0; i < 3; i++) f = next(f, { t: 'tick' });
  assert.equal(f.stage, 'ready'); // steps finished, still nothing saved
  assert.equal(next(f, { t: 'confirm' }).stage, 'saving');
});

test('reduced motion shows everything at once and still waits for confirm', () => {
  const f = start(3, true);
  assert.deepEqual([f.stage, f.shown], ['ready', 3]);
});

test('saved or saving cards cannot be dismissed', () => {
  const f = next(start(1, true), { t: 'confirm' });
  assert.equal(next(f, { t: 'dismiss' }).stage, 'saving');
  assert.equal(next(next(f, { t: 'saved' }), { t: 'dismiss' }).stage, 'saved');
});

test('failed save can be retried', () => {
  const f = next(next(start(1, true), { t: 'confirm' }), { t: 'fail' });
  assert.equal(next(f, { t: 'confirm' }).stage, 'saving');
});

test('undo targets the delete endpoint of the record type', () => {
  assert.equal(undoPath('add_transaction', 'a1'), '/transactions/a1');
  assert.equal(undoPath('set_budget', 'b1'), '/budgets/b1');
  assert.equal(undoPath('create_goal', 'g1'), '/goals/g1');
});
