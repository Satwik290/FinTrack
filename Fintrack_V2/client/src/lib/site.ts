const env = process.env.NEXT_PUBLIC_SITE_URL;
if (!env && process.env.NODE_ENV === 'production') {
  console.warn('NEXT_PUBLIC_SITE_URL is not set: using placeholder domain https://fintrack.example in sitemap, robots, canonical, Open Graph and JSON-LD.');
}

/** Public site origin, no trailing slash. Set NEXT_PUBLIC_SITE_URL in production. */
export const SITE_URL = (env || 'https://fintrack.example').replace(/\/+$/, '');
