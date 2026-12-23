import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSection, sectionHref, SECTION_ANCHOR } from './section.ts';

test('defaults', () => assert.deepEqual(parseSection(null, null), { section: 'front', filter: 'all' }));
test('markets stocks', () => assert.deepEqual(parseSection('markets', 'stocks'), { section: 'markets', filter: 'stocks' }));
test('case-insensitive, unknown falls back', () => {
  assert.deepEqual(parseSection('MARKETS', 'x'), { section: 'markets', filter: 'all' });
  assert.equal(parseSection('nope', null).section, 'front');
});
test('hrefs', () => {
  assert.equal(sectionHref('markets', 'funds'), '/wealth?s=markets&f=funds');
  assert.equal(sectionHref('front'), '/wealth');
  assert.equal(SECTION_ANCHOR.debt, 'wg-loans');
});
