import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CALCULATORS, getCalculator } from '@/lib/calculators';
import { SITE_URL } from '@/lib/site';
import CalcClient from './CalcClient';
import Explainer from '@/components/calculators/Explainer';
import OpenWithYourNumbers from '@/components/calculators/OpenWithYourNumbers';
import { calculatorJsonLd } from '@/components/calculators/seo';

export const dynamicParams = false;

export const generateStaticParams = () => CALCULATORS.map((c) => ({ slug: c.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const calc = getCalculator((await params).slug);
  if (!calc) return {};
  const path = `/calculators/${calc.slug}`;
  return {
    title: calc.seo.pageTitle,
    description: calc.seo.metaDescription,
    alternates: { canonical: path },
    openGraph: { title: calc.seo.pageTitle, description: calc.seo.metaDescription, url: `${SITE_URL}${path}`, type: 'website' },
    twitter: { card: 'summary' },
  };
}

export default async function CalculatorPage({ params }: Props) {
  const calc = getCalculator((await params).slug);
  if (!calc) notFound();
  const jsonLd = calculatorJsonLd(calc, `${SITE_URL}/calculators/${calc.slug}`);
  return (
    <>
      <h1 className="ft-pub-h1">{calc.title}</h1>
      <p className="ft-pub-lead">{calc.shortDescription}</p>
      <OpenWithYourNumbers slug={calc.slug} />
      <CalcClient slug={calc.slug} />
      <Explainer calc={calc} />
      <p className="ft-pub-signup">
        Want this filled in from your own accounts? <Link href="/auth?mode=signup">Create a free FinTrack account.</Link>
      </p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </>
  );
}
