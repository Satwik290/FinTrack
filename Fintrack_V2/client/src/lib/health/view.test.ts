import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statusMeta, coverageLabel, isEmpty } from './view.ts';
import type { HealthReport, Pillar, Status } from './types.ts';

const pillar = (status: Status): Pillar => ({ id: 'cashflow', name: 'n', advisor: 'CA', status, headline: 'h', metrics: [] });
const report = (statuses: Status[]): HealthReport => ({
  score: null,
  covered: statuses.filter((s) => s !== 'nodata').length,
  total: 6,
  region: 'IN',
  pillars: statuses.map(pillar),
});

test('statusMeta covers all four statuses with plain labels', () => {
  assert.deepEqual(statusMeta('good'), { label: 'On track', tone: 'ok' });
  assert.deepEqual(statusMeta('watch'), { label: 'Keep an eye', tone: 'warn' });
  assert.deepEqual(statusMeta('act'), { label: 'Needs action', tone: 'bad' });
  assert.deepEqual(statusMeta('nodata'), { label: 'Not enough data yet', tone: 'calm' });
});

test('coverageLabel is null when no area has data', () => {
  assert.equal(coverageLabel(report(['nodata', 'nodata'])), null);
});

test('coverageLabel reads "Based on 4 of 6 areas"', () => {
  assert.equal(coverageLabel(report(['good', 'watch', 'act', 'good', 'nodata', 'nodata'])), 'Based on 4 of 6 areas');
});

test('isEmpty is true when every pillar has no data', () => {
  assert.equal(isEmpty(report(['nodata', 'nodata', 'nodata', 'nodata', 'nodata', 'nodata'])), true);
});

test('isEmpty is false once one pillar has data', () => {
  assert.equal(isEmpty(report(['nodata', 'good'])), false);
});

test('isEmpty is true for a report with no pillars', () => {
  assert.equal(isEmpty(report([])), true);
});
