import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashSeed, mulberry32 } from './seed.ts';
import { moodFor, dayPart, skyBlobs, weatherLine } from './sky.ts';

test('seeded random is deterministic per seed and in [0,1)', () => {
  const a = mulberry32(hashSeed('x'));
  const b = mulberry32(hashSeed('x'));
  const va = [a(), a(), a()];
  assert.deepEqual(va, [b(), b(), b()]);
  for (const v of va) assert.ok(v >= 0 && v < 1);
  assert.notEqual(hashSeed('x'), hashSeed('y'));
});

test('skyBlobs stable within a day, different across days', () => {
  const s1 = hashSeed('2026-12-16:u1');
  assert.deepEqual(skyBlobs('calm', 'dusk', s1), skyBlobs('calm', 'dusk', s1));
  assert.notDeepEqual(skyBlobs('calm', 'dusk', s1), skyBlobs('calm', 'dusk', hashSeed('2026-12-17:u1')));
  assert.equal(skyBlobs('calm', 'dusk', s1).length, 3);
});

test('skyBlobs palette follows mood', () => {
  assert.equal(skyBlobs('hot', 'day', 1)[0].color, '#FF8A4C');
  assert.equal(skyBlobs('calm', 'day', 1)[0].color, '#3A5BFF');
});

test('moodFor thresholds', () => {
  assert.deepEqual([null, 79.9, 80, 100, 100.1].map(moodFor), ['neutral', 'calm', 'warm', 'warm', 'hot']);
});

test('dayPart by hour', () => {
  assert.deepEqual([4, 5, 16, 17, 21].map(dayPart), ['night', 'dawn', 'day', 'dusk', 'night']);
});

test('weatherLine copy', () => {
  assert.equal(
    weatherLine({ budgetUsedPct: 82, daysLeft: 15, netWorthDeltaPct: null }),
    'Clouds gathering. 82% of budget used, 15 days to go.',
  );
  assert.equal(
    weatherLine({ budgetUsedPct: 70, daysLeft: 15, netWorthDeltaPct: 3 }),
    "Clear skies. You're 30% under budget with 15 days to go.",
  );
  assert.equal(
    weatherLine({ budgetUsedPct: 112, daysLeft: 3, netWorthDeltaPct: null }),
    "Storm warning. You're 12% over budget.",
  );
  assert.equal(
    weatherLine({ budgetUsedPct: null, daysLeft: 15, netWorthDeltaPct: 2.5 }),
    'Fair weather. Net worth is up 2.5% this period.',
  );
  assert.equal(
    weatherLine({ budgetUsedPct: null, daysLeft: 15, netWorthDeltaPct: -1 }),
    'Cloudy. Net worth is down 1.0% this period.',
  );
  assert.equal(
    weatherLine({ budgetUsedPct: null, daysLeft: 15, netWorthDeltaPct: null }),
    'Your sky fills in as you add transactions.',
  );
});
