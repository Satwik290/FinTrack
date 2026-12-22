import type { Facts, Pillar, Rules, Status } from '../health.types';
import { fmt, pct } from './format';
import { allocationDrift, equityShare, targetEquity } from '../derive/allocation';

const base = { id: 'investing', name: 'Investing', advisor: 'CFA' } as const;

// Allocation, concentration and drift from a target mix. Advice is where new money goes; this check never returns 'act'.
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

  const target = targetEquity(f.age, f.profile?.riskProfile ?? null, r);
  const actual = equityShare(f.holdings);
  const drift = target === null ? null : allocationDrift(actual, target);
  const drifted = drift !== null && Math.abs(drift) >= r.driftWatch;
  const status: Status = concentrated || !enough || drifted ? 'watch' : 'good';
  const metrics = [
    { label: 'Stocks', value: pct(share('stock')) },
    { label: 'Funds', value: pct(share('fund')) },
    { label: 'Other', value: pct(share('manual')) },
    { label: 'SIPs', value: `${f.sipCount} (${fmt(f.sipMonthly)} a month)` },
  ];
  let note: string | undefined;
  let next: Pillar['next'] = status === 'good' ? undefined : { label: 'Check my allocation', kind: 'ask', target: 'Is my portfolio balanced?' };
  if (target === null) {
    note = 'Add your age and risk profile so I can suggest a target mix for you.';
    next = { label: 'Add your profile', kind: 'open', target: '/settings?tab=profile' };
  } else {
    metrics.unshift({ label: 'Target equity', value: `${Math.round(target)}%` }, { label: 'Your equity', value: `${Math.round(actual)}%` });
    if (drifted) {
      note =
        drift! > 0
          ? 'Your equity share is above your target. Send new SIPs and fresh money to debt funds until it settles; there is no need to rush into selling.'
          : 'Your equity share is below your target. Send new SIPs and fresh money to equity funds until it settles.';
    }
  }

  return {
    ...base,
    status,
    headline: concentrated
      ? `${top.name} is ${pct(topShare)} of your investments`
      : enough
        ? 'Your investments are spread out'
        : 'Few holdings so far',
    metrics,
    note,
    next,
  };
}
