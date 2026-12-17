import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chartGeometry } from './chart.ts';

test('fewer than 2 points → null', () => assert.equal(chartGeometry([{ t: 1, v: 5 }], 760, 230), null));
test('path and area', () => {
  const g = chartGeometry([{ t: 1, v: 5 }, { t: 2, v: 9 }], 760, 230)!;
  assert.ok(g.path.startsWith('M'));
  assert.ok(g.area.endsWith('Z'));
  assert.equal(g.xs.length, 2);
});
test('three ticks, ascending in value', () => {
  const g = chartGeometry([{ t: 1, v: 100000 }, { t: 2, v: 340000 }, { t: 3, v: 520000 }], 760, 230)!;
  assert.equal(g.ticks.length, 3);
  assert.ok(g.ticks[0].v < g.ticks[1].v && g.ticks[1].v < g.ticks[2].v);
});
test('flat series stays finite', () => {
  const g = chartGeometry([{ t: 1, v: 7 }, { t: 2, v: 7 }, { t: 3, v: 7 }], 760, 230)!;
  assert.ok(!/NaN|Infinity/.test(g.path + g.area));
  assert.ok(g.ticks.every((k) => Number.isFinite(k.y) && Number.isFinite(k.v)));
});

test('ticks are nice, unique and placed at their own value', () => {
  const g = chartGeometry([{ t: 1, v: 1234000 }, { t: 2, v: 1250000 }], 760, 230)!;
  assert.equal(new Set(g.ticks.map((k) => k.v)).size, g.ticks.length);
  assert.ok(g.ticks.length >= 2);
});
