import type { Metadata } from 'next';
import Link from 'next/link';
import { CALCULATORS } from '@/lib/calculators';
import { SITE_URL } from '@/lib/site';

const title = 'Free financial calculators | FinTrack';
const description = 'Ten free calculators for loans, savings, investing, retirement and debt. Estimates only, no sign-up needed.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/calculators' },
  openGraph: { title, description, url: `${SITE_URL}/calculators`, type: 'website' },
  twitter: { card: 'summary' },
};

export default function CalculatorsIndex() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: CALCULATORS.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.title,
      url: `${SITE_URL}/calculators/${c.slug}`,
    })),
  };
  return (
    <>
      <h1 className="ft-pub-h1">Financial calculators</h1>
      <p className="ft-pub-lead">Work out loan payments, savings goals, retirement needs and more. Free to use, no account needed.</p>
      <div className="ft-pub-grid">
        {CALCULATORS.map((c) => (
          <Link key={c.slug} href={`/calculators/${c.slug}`} className="ft-pub-card">
            <strong>{c.title}</strong>
            <span>{c.shortDescription}</span>
          </Link>
        ))}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
