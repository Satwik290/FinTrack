/* eslint-disable @typescript-eslint/no-explicit-any */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lifeCover } from './cover.ts';

const p = (type: string, sumInsured: number, isActive = true) => ({ type, sumInsured, isActive });
const mk = (policies: any[], need = 16000000): any => ({ insurancePolicies: policies, hlvMetrics: { requiredCoverage: need, gap: 0 } });

test('life only counts TERM_LIFE', () => assert.deepEqual(lifeCover(mk([p('TERM_LIFE', 10000000), p('HEALTH', 1000000)])), { have: 10000000, need: 16000000, gap: 6000000 }));
test('null without life policy', () => assert.equal(lifeCover(mk([p('HEALTH', 1000000)])), null));
test('inactive ignored', () => assert.equal(lifeCover(mk([p('TERM_LIFE', 1, false)])), null));
test('gap floors at 0', () => assert.equal(lifeCover(mk([p('TERM_LIFE', 20000000)]))!.gap, 0));
