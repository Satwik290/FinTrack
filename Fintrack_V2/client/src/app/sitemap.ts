import type { MetadataRoute } from 'next';
import { CALCULATORS } from '@/lib/calculators';
import { SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/calculators', '/privacy', '/terms', ...CALCULATORS.map((c) => `/calculators/${c.slug}`)].map((p) => ({ url: `${SITE_URL}${p}` }));
}
