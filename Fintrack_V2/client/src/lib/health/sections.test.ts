import { test } from 'node:test';
import assert from 'node:assert/strict';
import { needsDetails, sectionsOf } from './sections.ts';
import type { Pillar, Section } from './types.ts';

const pillar = (sections?: Section[]): Pillar => ({ id: 'tax-retirement-estate', name: 'x', advisor: 'CA', status: 'watch', headline: 'h', metrics: [], sections });
const sec = (o: Partial<Section>): Section => ({ id: 'tax', title: 'Tax', status: 'good', headline: 'h', metrics: [], ...o });

test('sectionsOf returns [] for a pillar without sections', () => {
  assert.deepEqual(sectionsOf(pillar()), []);
});
test('needsDetails is true for a nodata section with dataNeeded and false otherwise', () => {
  assert.equal(needsDetails(sec({ status: 'nodata', dataNeeded: ['Age'] })), true);
  assert.equal(needsDetails(sec({ status: 'nodata' })), false);
  assert.equal(needsDetails(sec({ status: 'nodata', dataNeeded: [] })), false);
  assert.equal(needsDetails(sec({ status: 'good', dataNeeded: ['Age'] })), false);
});
