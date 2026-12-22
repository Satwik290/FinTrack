import type { Facts, Pillar, Rules, Status } from '../health.types';
import { fmt, pct } from './format';

const base = { id: 'investing', name: 'Investing', advisor: 'CFA' } as const;

// Allocation and concentration only. Target-mix advice needs age and risk profile (project B),
// so this check never returns 'act'.
export function checkInvesting(f: Facts, r: Rules): Pillar {
  const total = f.holdings.reduce((s, h) => s + h.value, 0);
  if (f.holdings.length === 0 || total <= 0) {
    return {
      ...base,
      status: 'nodata',
      headline: 'No investments recorded yet',
      metrics: [],
      dataNeeded: ['Stocks, mutual funds or other investments under Wealth'],
    };
  }

  const share = (t: Facts['holdings'][number]['type']) =>
    f.holdings.filter((h) => h.type === t).reduce((s, h) => s + h.value, 0) / total;
  const top = [...f.holdings].sort((a, b) => b.value - a.value)[0];
  const topShare = top.value / total;

  const enough = f.holdings.length >= 3;
  const concentrated = enough && topShare > r.concentrationLimit;
  const status: Status = concentrated || !enough ? 'watch' : 'good';

  return {
    ...base,
    status,
    headline: concentrated
      ? `${top.name} is ${pct(topShare)} of your investments`
      : enough
        ? 'Your investments are spread out'
        : 'Few holdings so far',
    metrics: [
      { label: 'Stocks', value: pct(share('stock')) },
      { label: 'Funds', value: pct(share('fund')) },
      { label: 'Other', value: pct(share('manual')) },
      { label: 'SIPs', value: `${f.sipCount} (${fmt(f.sipMonthly)} a month)` },
    ],
    next:
      status === 'good'
        ? undefined
        : { label: 'Check my allocation', kind: 'ask', target: 'Is my portfolio balanced?' },
  };
}
