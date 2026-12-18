import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compoundInterest } from './compound-interest.ts';
import { sip } from './sip.ts';
import { inflation } from './inflation.ts';

const near = (a: number | undefined, b: number, eps = 0.01) =>
  assert.ok(a !== undefined && Math.abs(a - b) < eps, `${a} !~ ${b}`);
const row = (r: { rows: { label: string; value: number }[] }, re: RegExp) =>
  r.rows.find((x) => re.test(x.label))?.value;

test('compound interest basic and zero rate', () => {
  const r = compoundInterest.compute({ principal: 1000, ratePct: 10, years: 1, compoundsPerYear: 1, monthlyAdd: 0 });
  near(r.headline?.value, 1100);
  near(row(r, /interest/i), 100);
  assert.deepEqual(r.seriesKeys, ['balance', 'contributed']);
  const z = compoundInterest.compute({ principal: 1000, ratePct: 0, years: 1, compoundsPerYear: 12, monthlyAdd: 100 });
  near(z.headline?.value, 2200);
  near(row(z, /contributed/i), 2200);
});

test('compound interest monthly add and invalid', () => {
  const r = compoundInterest.compute({ principal: 0, ratePct: 12, years: 1, compoundsPerYear: 12, monthlyAdd: 1000 });
  near(r.headline?.value, 12682.5);
  const bad = compoundInterest.compute({ principal: 1000, ratePct: 10, years: 1, compoundsPerYear: 0, monthlyAdd: 0 });
  assert.ok(bad.message && !bad.headline);
});

test('sip', () => {
  const r = sip.compute({ monthly: 1000, ratePct: 12, years: 1, stepUpPct: 0 });
  near(r.headline?.value, 12682.5);
  near(row(r, /invested/i), 12000);
  const s = sip.compute({ monthly: 1000, ratePct: 0, years: 2, stepUpPct: 10 });
  near(row(s, /invested/i), 25200);
  near(s.headline?.value, 25200);
  assert.deepEqual(sip.prefill?.({ liabilities: [], goals: [], mfSipMonthly: 5000 }), { monthly: 5000 });
  assert.deepEqual(sip.prefill?.({ liabilities: [], goals: [] }), {});
  assert.ok(sip.compute({ monthly: -1, ratePct: 12, years: 1, stepUpPct: 0 }).message);
});

test('inflation', () => {
  const r = inflation.compute({ amount: 100, ratePct: 6, years: 10 });
  near(r.headline?.value, 179.08);
  near(row(r, /buys/i), 55.84);
  near(inflation.compute({ amount: 100, ratePct: 0, years: 10 }).headline?.value, 100);
  assert.ok(inflation.compute({ amount: 100, ratePct: 6, years: 0 }).message);
});

test('seo rules', () => {
  const all = [compoundInterest, sip, inflation];
  for (const c of all) {
    const s = c.seo;
    assert.ok(s.pageTitle.length <= 60, c.slug);
    assert.ok(s.metaDescription.length >= 120 && s.metaDescription.length <= 160, `${c.slug} ${s.metaDescription.length}`);
    assert.ok(s.faq.length >= 4 && s.faq.length <= 6);
    assert.ok(s.related.length >= 2 && s.related.length <= 3);
    assert.ok(!/[$€£₹]|lakh|crore/i.test(JSON.stringify(s)), c.slug);
  }
  assert.equal(new Set(all.map((c) => c.seo.intro)).size, 3);
});
