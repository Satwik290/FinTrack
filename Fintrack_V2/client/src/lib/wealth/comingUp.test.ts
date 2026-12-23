import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comingUp, loanDue } from './comingUp.ts';
import type { WealthSummary } from '../../hooks/usewealth.ts';

const today = new Date(2026, 11, 23, 15, 0);
const s = (x: object) => ({ liabilities: [], mfHoldings: [], insurancePolicies: [], ...x }) as unknown as WealthSummary;
const loan = (dueDate?: string, x = {}) => s({ liabilities: [{ id: 'l', loanName: 'Home', dueDate, emiInCents: 4200000, remainingBalanceInCents: 100, ...x }] });
const policy = (nextDueDate: string, x = {}) => s({ insurancePolicies: [{ id: 'p', policyName: 'Life', premiumAmount: 18400, nextDueDate, isActive: true, ...x }] });
const day = (d?: Date) => d && `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

test('a loan due day rolls to the next month', () => {
  assert.equal(day(comingUp(loan('15'), today).items[0].date), '2027-1-15');
  assert.equal(day(comingUp(loan('2026-10-10'), today).items[0].date), '2027-1-10');
  assert.equal(comingUp(loan('15'), today).items[0].amount, 42000);
});
test('due today counts', () => assert.equal(day(comingUp(loan('23'), today).items[0].date), '2026-12-23'));
test('a first payment later than next month is not pulled forward', () => {
  assert.equal(comingUp(loan('2027-06-10'), today).items.length, 0);
});
test('day 31 falls on the last day of a short month', () => {
  assert.equal(day(comingUp(loan('31'), new Date(2027, 1, 1)).items[0].date), '2027-2-28');
});
test('loans without a date or a balance are left out', () => {
  for (const x of [loan(), loan('abc'), loan('0'), loan('15', { remainingBalanceInCents: 0 })]) assert.equal(comingUp(x, today).items.length, 0);
});
test('SIP on its day', () => {
  const r = comingUp(s({ mfHoldings: [{ id: 'f', schemeName: 'Index', isSIP: true, sipDay: 5, sipAmount: 15000 }, { id: 'g', schemeName: 'Lump', isSIP: false }] }), today);
  assert.deepEqual(r.items.map((i) => [i.kind, day(i.date), i.amount]), [['sip', '2027-1-5', 15000]]);
});
test('an overdue premium stays visible', () => {
  const r = comingUp(policy('2026-12-20'), today);
  assert.equal(r.items[0].overdue, true);
  assert.equal(r.nextPremium?.id, 'p');
});
test('a later premium is next but not in the total', () => {
  const r = comingUp(policy('2027-03-03T00:00:00.000Z'), today);
  assert.equal(r.total, 0);
  assert.equal(r.nextPremium?.amount, 18400);
});
test('inactive policies are ignored', () => assert.equal(comingUp(policy('2027-01-14', { isActive: false }), today).nextPremium, null));
test('sorted by date with a total', () => {
  const r = comingUp({ ...loan('10'), insurancePolicies: policy('2027-01-14').insurancePolicies, mfHoldings: [{ id: 'f', schemeName: 'I', isSIP: true, sipDay: 5, sipAmount: 15000 }] } as unknown as WealthSummary, today);
  assert.deepEqual(r.items.map((i) => i.kind), ['sip', 'emi', 'premium']);
  assert.equal(r.total, 75400);
});
test('a dated loan or card with no monthly amount still shows, outside the total', () => {
  const r = comingUp(loan('5', { emiInCents: undefined }), today);
  assert.deepEqual(r.items.map((i) => [day(i.date), i.amount]), [['2027-1-5', null]]);
  assert.equal(r.total, 0);
});
test('the next due date of one loan', () => {
  assert.equal(day(loanDue(loan('5').liabilities[0], today) ?? undefined), '2027-1-5');
  assert.equal(loanDue(loan('abc').liabilities[0], today), null);
});
