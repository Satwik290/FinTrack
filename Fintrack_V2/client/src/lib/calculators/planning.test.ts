import { test } from 'node:test';
import assert from 'node:assert/strict';
import { savingsGoal } from './savings-goal.ts';
import { emergencyFund } from './emergency-fund.ts';
import { retirement } from './retirement.ts';
import { isoInMonths } from './dates.ts';

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const inMonths = (n: number) => isoInMonths(n);
const find = (r: { rows: { label: string; value: number }[] }, re: RegExp) => r.rows.find((x) => re.test(x.label))?.value;
const day = (offset: number) => iso(new Date(Date.now() + offset * 86400000));

test('savings goal basics', () => {
  assert.equal(savingsGoal.compute({ target: 12000, saved: 0, months: 12, ratePct: 0 }).headline?.value, 1000);
  assert.equal(savingsGoal.compute({ target: 12000, saved: 20000, months: 12, ratePct: 5 }).headline?.value, 0);
  assert.ok(savingsGoal.compute({ target: 12000, saved: 0, months: 0, ratePct: 0 }).message);
});

test('savings goal deadline and prefill', () => {
  const v = { target: 12000, saved: 0, months: 18, ratePct: 0 };
  const g = savingsGoal.goal!(v, savingsGoal.compute(v));
  assert.equal(g.title, 'Savings goal');
  assert.equal(g.target, 12000);
  assert.match(g.deadline, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(g.deadline, inMonths(18));
  const p = savingsGoal.prefill!({
    liabilities: [],
    goals: [
      { title: 'old', target: 1, current: 0, deadline: day(-10) },
      { title: 'far', target: 9000, current: 10, deadline: day(300) },
      { title: 'near', target: 5000, current: 200, deadline: day(60) },
    ],
  });
  assert.equal(p.target, 5000);
  assert.equal(p.saved, 200);
  assert.ok(p.months! >= 1 && p.months! <= 3);
  assert.deepEqual(savingsGoal.prefill!({ liabilities: [], goals: [{ title: 'x', target: 1, current: 0, deadline: day(-1) }] }), {});
});

test('savings goal prefill stays inside input limits', () => {
  assert.deepEqual(savingsGoal.prefill!({ liabilities: [], goals: [{ title: 'tiny', target: 0, current: 0, deadline: day(30) }] }), {});
  const p = savingsGoal.prefill!({ liabilities: [], goals: [{ title: 'big', target: 5e12, current: 6e12, deadline: day(30) }] });
  assert.equal(p.target, 1e10);
  assert.equal(p.saved, 1e10);
});

test('emergency fund', () => {
  const r = emergencyFund.compute({ monthlySpend: 2000, monthsCover: 6, saved: 5000 });
  assert.equal(r.headline?.value, 12000);
  assert.equal(find(r, /still needed/i), 7000);
  assert.equal(find(r, /months of cover/i), 2.5);
  assert.equal(find(emergencyFund.compute({ monthlySpend: 2000, monthsCover: 6, saved: 99999 }), /still needed/i), 0);
  const g = emergencyFund.goal!({ monthlySpend: 2000, monthsCover: 6, saved: 0 }, r);
  assert.equal(g.title, 'Emergency fund');
  assert.equal(g.target, 12000);
  assert.equal(g.deadline, inMonths(12));
  assert.deepEqual(emergencyFund.prefill!({ liabilities: [], goals: [], monthlySpend: 1500 }), { monthlySpend: 1500 });
  assert.deepEqual(emergencyFund.prefill!({ liabilities: [], goals: [] }), {});
});

const base = { currentAge: 30, retireAge: 31, monthlySpend: 1000, saved: 0, monthlySaving: 0, returnPct: 0, inflationPct: 0, withdrawalPct: 4 };

test('retirement', () => {
  const bad = retirement.compute({ ...base, retireAge: 30 });
  assert.match(bad.message ?? '', /age/i);
  const r = retirement.compute(base);
  assert.equal(find(r, /corpus needed/i), 300000);
  assert.equal(find(r, /projected/i), 0);
  assert.equal(r.headline?.value, 300000);
  assert.equal(find(r, /extra monthly/i), 25000);
  const ok = retirement.compute({ ...base, saved: 400000 });
  assert.equal(ok.headline?.value, 0);
  assert.equal(find(ok, /extra monthly/i), 0);
  const g = retirement.goal!(base, r);
  assert.equal(g.title, 'Retirement corpus');
  assert.equal(g.target, 300000);
  assert.equal(g.deadline, inMonths(12));
  assert.deepEqual(retirement.prefill!({ liabilities: [], goals: [], netWorth: 50000, monthlySpend: 800 }), { saved: 50000, monthlySpend: 800 });
  assert.deepEqual(retirement.prefill!({ liabilities: [], goals: [], netWorth: -5 }), {});
});
