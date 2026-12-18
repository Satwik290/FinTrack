import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CALCULATORS, getCalculator } from './index.ts';
import type { Calculator } from './types.ts';

const seoStrings = (c: Calculator): string[] => {
  const s = c.seo;
  return [s.pageTitle, s.metaDescription, s.intro, s.howItWorks, ...s.faq.flatMap((f) => [f.q, f.a])];
};

test('ten calculators, unique URL-safe slugs, in spec order', () => {
  assert.deepEqual(
    CALCULATORS.map((c) => c.slug),
    ['loan-emi', 'mortgage', 'compound-interest', 'sip', 'savings-goal', 'retirement', 'emergency-fund', 'debt-payoff', 'inflation', 'net-worth'],
  );
  for (const c of CALCULATORS) {
    assert.match(c.slug, /^[a-z0-9-]+$/);
    assert.ok(c.title.trim().length > 0, c.slug);
  }
});

test('getCalculator', () => {
  assert.equal(getCalculator('sip')?.slug, 'sip');
  assert.equal(getCalculator('nope'), undefined);
});

test('seo content rules', () => {
  const slugs = new Set(CALCULATORS.map((c) => c.slug));
  for (const c of CALCULATORS) {
    const s = c.seo;
    assert.ok(s.pageTitle.length <= 60, `${c.slug} title ${s.pageTitle.length}`);
    assert.ok(s.metaDescription.length >= 120 && s.metaDescription.length <= 160, `${c.slug} meta ${s.metaDescription.length}`);
    assert.ok(s.faq.length >= 4 && s.faq.length <= 6, `${c.slug} faq`);
    assert.ok(s.related.length >= 2 && s.related.length <= 3, `${c.slug} related`);
    for (const r of s.related) {
      assert.ok(slugs.has(r), `${c.slug} related ${r}`);
      assert.notEqual(r, c.slug);
    }
    for (const t of seoStrings(c)) {
      assert.doesNotMatch(t, /[$€£₹¥]/, `${c.slug}: ${t}`);
      assert.doesNotMatch(t, /lakh|crore/i, `${c.slug}: ${t}`);
    }
  }
  assert.equal(new Set(CALCULATORS.map((c) => c.seo.intro)).size, CALCULATORS.length);
  assert.equal(new Set(CALCULATORS.map((c) => c.seo.howItWorks)).size, CALCULATORS.length);
});

test('inputs: min <= default <= max', () => {
  for (const c of CALCULATORS)
    for (const i of c.inputs) assert.ok(i.min <= i.default && i.default <= i.max, `${c.slug}.${i.key}`);
});

test('compute on defaults is finite and has no message', () => {
  for (const c of CALCULATORS) {
    const r = c.compute(Object.fromEntries(c.inputs.map((i) => [i.key, i.default])));
    assert.equal(r.message, undefined, `${c.slug}: ${r.message}`);
    const nums = [
      ...(r.headline ? [r.headline.value] : []),
      ...r.rows.map((x) => x.value),
      ...(r.series ?? []).flatMap((p) => Object.values(p)),
    ];
    for (const n of nums) assert.ok(Number.isFinite(n), `${c.slug}: ${n}`);
  }
});
