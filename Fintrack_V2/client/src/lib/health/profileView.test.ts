import test from 'node:test';
import assert from 'node:assert/strict';
import { profileCompleteness, parseTabParam } from './profileView.ts';
import type { Profile } from './types.ts';

const full: Profile = { birthYear: 1990, riskProfile: 'balanced', incomeType: 'salaried', dependents: 1, region: 'IN', currency: 'INR', confirmedNoLoans: false, confirmedNoInsurance: false };

test('completeness counts birthYear, riskProfile, incomeType, dependents, region', () => {
  assert.deepEqual(profileCompleteness(full), { done: 5, total: 5, missing: [] });
  assert.deepEqual(profileCompleteness({ ...full, dependents: null, riskProfile: null }), {
    done: 3, total: 5, missing: ['Risk profile', 'Dependents'],
  });
});

test('completeness of null is 0 of 5 with all five missing', () => {
  const c = profileCompleteness(null);
  assert.equal(c.done, 0);
  assert.equal(c.total, 5);
  assert.equal(c.missing.length, 5);
});

test('parseTabParam accepts known ids and falls back to profile', () => {
  assert.equal(parseTabParam('records'), 'records');
  assert.equal(parseTabParam('appearance'), 'appearance');
  assert.equal(parseTabParam('nope'), 'profile');
  assert.equal(parseTabParam(null), 'profile');
});

import { unwrapBody } from './profileView.ts';
test('unwrapBody returns null for a wrapped null and the data for a wrapped value', () => {
  assert.equal(unwrapBody({ success: true, data: null }), null);
  assert.deepEqual(unwrapBody({ success: true, data: { a: 1 } }), { a: 1 });
  assert.deepEqual(unwrapBody({ a: 1 }), { a: 1 });
});
