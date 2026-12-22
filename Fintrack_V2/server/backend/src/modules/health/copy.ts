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
  [/\btax|regime|80c|deduct|advance tax|\bgst\b|can i claim|retire|pension|corpus|nominee|nomination|estate|\bmy will\b/i, 'tax-retirement-estate'],
  [/budget|spend|saving|income|cash ?flow/i, 'cashflow'],
];

const SECTION_ROUTES: [RegExp, 'tax' | 'retirement' | 'estate'][] = [
  [/regime|80c|deduct|advance|gst|claim|tax/i, 'tax'],
  [/retire|pension|corpus/i, 'retirement'],
  [/nominee|will|estate/i, 'estate'],
];

/** Answer from the matching pillar, or null so the caller can try something else. */
export function answerFrom(transcript: string, report: HealthReport): string | null {
  const route = ROUTES.find(([re]) => re.test(transcript));
  const p = route && report.pillars.find((x) => x.id === route[1]);
  if (!p) return null;
  if (p.id === 'tax-retirement-estate') {
    // Say why there is no answer yet, instead of silence.
    if (p.status === 'nodata') return `${p.name}: ${p.headline}.${p.note ? ` ${p.note}` : ''}`;
    const sid = SECTION_ROUTES.find(([re]) => re.test(transcript))?.[1];
    const s = p.sections?.find((x) => x.id === sid);
    if (s) {
      if (s.status === 'nodata') return `${s.title}: ${s.headline}.`;
      return `${s.title}: ${s.headline}.${s.note ? ` ${s.note}` : ''}${s.next ? ` Next step: ${s.next.label}.` : ''}`;
    }
  }
  if (p.status === 'nodata') return null;
  return `${p.name}: ${p.headline}.${p.note ? ` ${p.note}` : ''}${p.next ? ` Next step: ${p.next.label}.` : ''}`;
}
