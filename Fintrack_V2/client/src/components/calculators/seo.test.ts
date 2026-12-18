import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculatorJsonLd } from './seo.ts';
import { CALCULATORS } from '../../lib/calculators/index.ts';

type J = Record<string, unknown> & { mainEntity?: { '@type': string; acceptedAnswer: { text: string } }[] };

test('calculatorJsonLd emits WebApplication and FAQPage for every calculator', () => {
  for (const c of CALCULATORS) {
    const out = calculatorJsonLd(c, `https://example.com/calculators/${c.slug}`) as J[];
    const app = out.find((o) => o['@type'] === 'WebApplication')!;
    assert.equal(app.name, c.title);
    assert.equal(app.url, `https://example.com/calculators/${c.slug}`);
    assert.equal(app.applicationCategory, 'FinanceApplication');
    const faq = out.find((o) => o['@type'] === 'FAQPage')!;
    assert.equal(faq.mainEntity!.length, c.seo.faq.length);
    for (const e of faq.mainEntity!) {
      assert.equal(e['@type'], 'Question');
      assert.ok(e.acceptedAnswer.text.length > 0);
    }
  }
});
