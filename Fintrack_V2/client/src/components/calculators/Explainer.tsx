import Link from 'next/link';
import { getCalculator } from '../../lib/calculators/index.ts';
import type { Calculator } from '../../lib/calculators/types.ts';

/** Server component: all text is in the HTML for crawlers. */
export default function Explainer({ calc }: { calc: Calculator }) {
  const related = calc.seo.related.map((s) => getCalculator(s)).filter((c) => !!c);
  return (
    <div className="ft-calc-explainer">
      <p className="ft-calc-intro">{calc.seo.intro}</p>
      <h2>How it works</h2>
      <p>{calc.seo.howItWorks}</p>
      <h2>Frequently asked questions</h2>
      {calc.seo.faq.map((f) => (
        <details key={f.q} className="ft-calc-faq">
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
      {related.length > 0 && (
        <>
          <h2>Related calculators</h2>
          <ul className="ft-calc-related">
            {related.map((c) => (
              <li key={c.slug}><Link href={`/calculators/${c.slug}`}>{c.title}</Link></li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
