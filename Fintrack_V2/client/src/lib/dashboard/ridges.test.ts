import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRidges } from './ridges.ts';
import { detectEvents } from './events.ts';

test('buildRidges: fewer than 2 points gives one flat ridge', () => {
  assert.deepEqual(buildRidges([{ t: 1, v: 100 }], null), [[0.5, 0.5]]);
  assert.deepEqual(buildRidges([], null), [[0.5, 0.5]]);
});

test('buildRidges: front ridge ends at the live value, earlier ridges held flat', () => {
  const r = buildRidges([{ t: 1, v: 100 }, { t: 2, v: 200 }], { t: 3, v: 400 });
  assert.equal(r.length, 3);
  assert.deepEqual(r[2], [0, 1 / 3, 1]);
  assert.deepEqual(r[0], [0, 0, 0]);
});

test('buildRidges: negatives normalise, flat series is 0.5', () => {
  assert.deepEqual(buildRidges([{ t: 1, v: -500 }, { t: 2, v: -100 }], null)[1], [0, 1]);
  assert.deepEqual(buildRidges([{ t: 1, v: 5 }, { t: 2, v: 5 }], null)[1], [0.5, 0.5]);
});

test('buildRidges: caps the number of ridges', () => {
  const pts = Array.from({ length: 10 }, (_, i) => ({ t: i, v: i }));
  assert.equal(buildRidges(pts, null).length, 6);
  assert.equal(buildRidges(pts, null, 3).length, 3);
});

test('detectEvents: income jump first, then category spike in another month', () => {
  assert.deepEqual(
    detectEvents([
      { key: '2026-07', income: 50000, byCategory: { Travel: 2000, Food: 6000 } },
      { key: '2026-08', income: 50000, byCategory: { Travel: 30000, Food: 6000 } },
      { key: '2026-09', income: 65000, byCategory: { Travel: 2000, Food: 6000 } },
    ]),
    [
      { key: '2026-09', label: 'Income jump' },
      { key: '2026-08', label: 'Travel spike' },
    ],
  );
});

test('detectEvents: nothing for empty or steady months', () => {
  assert.deepEqual(detectEvents([]), []);
  assert.deepEqual(
    detectEvents([
      { key: '2026-07', income: 50000, byCategory: { Food: 6000 } },
      { key: '2026-08', income: 51000, byCategory: { Food: 6200 } },
    ]),
    [],
  );
});

test('snapshotDeltaPct compares snapshot with snapshot, never live with snapshot', async () => {
  const { snapshotDeltaPct } = await import('./ridges.ts');
  assert.equal(snapshotDeltaPct([]), null);
  assert.equal(snapshotDeltaPct([{ netWorth: 100 }]), null);
  assert.equal(snapshotDeltaPct([{ netWorth: 0 }, { netWorth: 50 }]), null);
  assert.equal(snapshotDeltaPct([{ netWorth: 100 }, { netWorth: 120 }, { netWorth: 150 }]), 50);
  assert.equal(snapshotDeltaPct([{ netWorth: -100 }, { netWorth: -50 }]), 50);
});
