import type { HealthReport, Pillar, PillarId } from './health.types';

const EMPTY = 'Add a few transactions and I will start checking your money.';

/** One proactive line. Worst first: act, then watch, then good. No model involved. */
export function greetingFrom(report: HealthReport): string {
  const pick = (s: Pillar['status']) => report.pillars.find((p) => p.status === s);
  const p = pick('act') ?? pick('watch') ?? pick('good');
  return p ? `${p.headline}.` : EMPTY;
}

// Order matters: 'mutual fund' must reach investing before liquidity's bare 'fund'.
const ROUTES: [RegExp, PillarId][] = [
  [/document|where is my|where are my|scam|snapshot|net worth/i, 'habits'],
  [/\binvest|portfolio|\bsips?\b|mutual|stock|allocation/i, 'investing'],
  [/emergency|\bfund\b|liquid/i, 'liquidity'],
  [/\bdebt|\bloan|\bemi\b|credit card/i, 'debt'],
  [/insurance|\bcover\b|\bpolicy|premium/i, 'insurance'],
  [/\btax|retire|nominee|nomination|estate|\bmy will\b/i, 'tax-retirement-estate'],
  [/budget|spend|saving|income|cash ?flow/i, 'cashflow'],
];

/** Answer from the matching pillar, or null so the caller can try something else. */
export function answerFrom(transcript: string, report: HealthReport): string | null {
  const route = ROUTES.find(([re]) => re.test(transcript));
  const p = route && report.pillars.find((x) => x.id === route[1]);
  if (!p || p.status === 'nodata') return null;
  return `${p.name}: ${p.headline}.${p.note ? ` ${p.note}` : ''}${p.next ? ` Next step: ${p.next.label}.` : ''}`;
}
