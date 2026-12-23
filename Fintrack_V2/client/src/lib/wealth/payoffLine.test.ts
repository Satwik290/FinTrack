import { test } from 'node:test';
import assert from 'node:assert/strict';
import { payoffLine } from './payoffLine.ts';
import type { Liability } from '../../hooks/usewealth.ts';

const loan = (id: string, bal: number, rate: number, emi?: number): Liability => ({
  id, loanName: id, category: 'Other', totalPrincipalInCents: bal * 200, interestRate: rate,
  remainingBalanceInCents: bal * 100, emiInCents: emi && emi * 100, createdAt: '', updatedAt: '',
});
const today = new Date(2026, 11, 23);
const ym = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}`;

test('adds the loans together and falls to zero', () => {
  const r = payoffLine([loan('home', 3100000, 8.5, 42000), loan('car', 300000, 9.2, 16500)], today);
  assert.deepEqual(r.clears.map((c) => [c.id, ym(c.on)]), [['car', '2028-8'], ['home', '2035-9']]);
  assert.deepEqual(r.points[0], { year: 2026, balance: 3400000 });
  assert.deepEqual(r.points.at(-1), { year: 2035, balance: 0 });
  assert.ok(r.points.every((p, i, a) => i === 0 || p.balance < a[i - 1].balance));
});
test('loans that cannot be forecast are named, not drawn', () => {
  const r = payoffLine([loan('friend', 1000, 0), loan('card', 100000, 36, 1000)], today);
  assert.deepEqual(r.left, [{ id: 'friend', name: 'friend', why: 'no-emi' }, { id: 'card', name: 'card', why: 'never' }]);
  assert.deepEqual(r.points, []);
});
test('a loan already paid off is ignored', () => {
  assert.deepEqual(payoffLine([loan('old', 0, 9, 100)], today), { points: [], clears: [], left: [] });
});
test('no loans gives nothing', () => assert.deepEqual(payoffLine([], today), { points: [], clears: [], left: [] }));
