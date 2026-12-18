import type { Calculator } from '../../lib/calculators/types.ts';

/** schema.org WebApplication + FAQPage for one calculator page. Plain objects, no JSX. */
export function calculatorJsonLd(calc: Calculator, url: string): object[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: calc.title,
      url,
      description: calc.seo.metaDescription,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Any',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: calc.seo.faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ];
}
