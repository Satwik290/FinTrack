import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tintFor, PALETTE, OTHER_TINT } from './categories.ts';

function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test('named categories keep their dashboard colours', () => {
  assert.deepEqual(tintFor('Food'), ['#DCE5FF', '#1E4FB8']);
  assert.deepEqual(tintFor('Groceries'), ['#DCE5FF', '#1E4FB8']);
  assert.deepEqual(tintFor('Travel'), ['#D3F3EC', '#0B6B5C']);
  assert.deepEqual(tintFor('Shopping'), ['#FFE6D6', '#9E4418']);
  assert.deepEqual(tintFor('Bills'), ['#F3E3F7', '#7B3A8C']);
  assert.deepEqual(tintFor('Entertainment'), ['#FFF0C2', '#7a6420']);
  assert.deepEqual(tintFor('Salary'), ['#E3F7EA', '#0E6B3A']);
  assert.deepEqual(tintFor('Other'), ['#ECE8E1', '#55534F']);
});
test('unnamed categories get a stable tint from their name alone', () => {
  assert.deepEqual(tintFor('Pets'), tintFor('Pets'));
  assert.ok(PALETTE.some((p) => p[0] === tintFor('Pets')[0]));
});
test('every tint pair meets AA (4.5:1)', () => {
  for (const [bg, fg] of [...PALETTE, OTHER_TINT]) assert.ok(contrast(fg, bg) >= 4.5, `${fg} on ${bg}: ${contrast(fg, bg).toFixed(2)}`);
});
