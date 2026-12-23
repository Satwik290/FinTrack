import { test } from 'node:test';
import assert from 'node:assert/strict';
import { barScale, monthBars, tickLabels, type MonthBar } from './bars.ts';

const snap = (timestamp: string, netWorth: number, totalAssets = 100, totalLiabilities = 0) => ({ timestamp, netWorth, totalAssets, totalLiabilities });
const live = (netWorth: number, totalAssets = 100) => ({ netWorth, totalAssets, totalLiabilities: totalAssets - netWorth });
const bar = (from: number, to: number): MonthBar => ({ key: 'k', month: new Date(), until: null, from, to, share: null });

test('a bar runs from one snapshot to the next and is named after the month it covers', () => {
  const bars = monthBars([snap('2026-11-01T00:00:00Z', 50), snap('2026-12-01T00:00:00Z', 54)], live(53));
  assert.deepEqual(bars.map((b) => [b.key, b.from, b.to]), [['2026-11', 50, 54], ['2026-12', 54, 53]]);
});
test('a server ahead of or behind UTC still names the right month', () => {
  assert.equal(monthBars([snap('2026-11-30T18:30:00Z', 1)], live(2))[0].key, '2026-12');
  assert.equal(monthBars([snap('2026-12-01T05:00:00Z', 1)], live(2))[0].key, '2026-12');
});
test('the month date shows the same month in the reader time zone', () => {
  const b = monthBars([snap('2026-11-30T18:30:00Z', 1)], live(2))[0];
  assert.equal(b.month.getMonth(), 11);
});
test('no history gives no bars', () => assert.deepEqual(monthBars([], live(5)), []));
test('share is what is yours of what you own, at the end of the bar', () => {
  const share = (n: number, a: number) => monthBars([snap('2026-12-01T00:00:00Z', 1)], live(n, a))[0].share;
  assert.equal(share(66, 100), 0.66);
  assert.equal(share(-20, 100), 0);
  assert.equal(share(-20, 0), null);
});
test('scale holds every bar, below zero too', () => {
  const s = barScale([bar(-10, 5), bar(5, 20)]);
  assert.ok(s.lo <= -10 && s.hi >= 20);
  assert.ok(s.ticks.length >= 3 && s.ticks.length <= 7, String(s.ticks));
  assert.ok(s.ticks.every((t) => t >= s.lo && t <= s.hi));
});
test('scale has 3 to 7 ticks for ordinary ranges', () => {
  for (const [a, b] of [[5240000, 6500000], [0, 1], [99, 101], [1e5, 9e9], [-3e6, -1e6], [0, 0.4]]) {
    const { ticks } = barScale([bar(a, b)]);
    assert.ok(ticks.length >= 3 && ticks.length <= 7, `${a}..${b}: ${ticks}`);
  }
});
test('a flat history still has height', () => {
  for (const v of [0, 7, -7]) { const s = barScale([bar(v, v)]); assert.ok(s.hi > s.lo && s.lo <= v && s.hi >= v); }
});
test('a missing month is shown as a span, not blamed on one month', () => {
  const bars = monthBars([snap('2026-09-01T00:00:00Z', 10), snap('2026-11-01T00:00:00Z', 30)], live(40), new Date(2026, 11, 23));
  assert.deepEqual(bars.map((b) => [b.month.getMonth(), b.until?.getMonth() ?? null]), [[8, 9], [10, 11]]);
  const full = monthBars([snap('2026-11-01T00:00:00Z', 10), snap('2026-12-01T00:00:00Z', 30)], live(40), new Date(2026, 11, 23));
  assert.deepEqual(full.map((b) => b.until), [null, null]);
});
test('no scale is crowded, and zero is never minus zero', () => {
  for (let i = 1; i < 400; i++) {
    const { ticks } = barScale([bar(-i * 3, i * i * 7)]);
    assert.ok(ticks.length >= 3 && ticks.length <= 7, `${i}: ${ticks}`);
    assert.ok(!ticks.some((t) => Object.is(t, -0)));
  }
  const { ticks } = barScale([bar(2140000, 2830000)]);
  assert.ok(ticks.length <= 7, String(ticks));
});
test('axis labels never repeat, and hide when amounts are hidden', () => {
  for (const [a, b] of [[12000000, 12300000], [25000000, 25500000], [5240000, 6500000], [0, 1]]) {
    const labels = tickLabels(barScale([bar(a, b)]).ticks);
    assert.equal(new Set(labels).size, labels.length, String(labels));
  }
  assert.deepEqual(tickLabels([1, 2], true), ['••••', '••••']);
});
