import { CALCULATORS } from '@/lib/calculators';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

export function GET() {
  const body = `# FinTrack

> Personal finance tracker: expenses, budgets, a seven-area Money Health check, a copilot, and tax, retirement and estate planning. AI is opt-in.

## Pages
- [Home](${SITE_URL}/)
- [Calculators](${SITE_URL}/calculators)
${CALCULATORS.map((c) => `- [${c.seo.pageTitle}](${SITE_URL}/calculators/${c.slug}): ${c.seo.metaDescription}`).join('\n')}
- [Privacy](${SITE_URL}/privacy)
- [Terms](${SITE_URL}/terms)
`;
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
