import type { Facts, Pillar, Rules, Status } from '../health.types';
import { fmt } from './format';

const base = { id: 'insurance', name: 'Insurance', advisor: 'CA' } as const;
const DAY = 86_400_000;

export function checkInsurance(f: Facts, r: Rules): Pillar {
  const health = f.insurance.filter((p) => p.type === 'HEALTH');
  const term = f.insurance.filter((p) => p.type === 'TERM_LIFE');
  const termSum = term.reduce((s, p) => s + p.sumInsured, 0);
  const healthSum = health.reduce((s, p) => s + p.sumInsured, 0);
  const dependents = f.profile?.dependents ?? null;
  const termRequired = dependents !== 0;
  const depNote = dependents === null ? ' Add how many people depend on you so I can size term cover properly.' : '';
  const horizon = f.now.getTime() + r.dueSoonDays * DAY;
  const due = f.insurance.filter((p) => p.nextDueDate.getTime() <= horizon);
  const dueAmount = due.reduce((s, p) => s + p.premium, 0);

  const metrics = [
    { label: 'Health cover', value: health.length > 0 ? 'Yes' : 'None recorded' },
    { label: 'Term life cover', value: term.length > 0 ? fmt(termSum) : termRequired ? 'None recorded' : 'Not needed' },
    { label: 'Premiums due in 30 days', value: `${due.length} (${fmt(dueAmount)})` },
  ];
  const next = { label: 'Add or review policies', kind: 'open', target: '/wealth' } as const;

  if (f.insurance.length === 0 && f.profile?.confirmedNoInsurance) {
    return {
      ...base,
      status: 'watch',
      headline: 'You have no insurance recorded',
      metrics: [],
      note: 'Health cover is the first gap to close, because one hospital stay can undo years of saving. Term life cover matters if anyone depends on your income.',
      next,
    };
  }
  if (f.insurance.length === 0) {
    return {
      ...base,
      status: 'nodata',
      headline: 'No insurance recorded yet',
      metrics: [],
      note: 'Add your health and term life policies under Wealth so I can check your cover.',
      dataNeeded: ['Health and term life policies under Wealth'],
      next,
    };
  }
  if (health.length === 0 || (term.length === 0 && termRequired)) {
    const missing = health.length === 0 ? 'health' : 'term life';
    return {
      ...base,
      status: 'act',
      headline: `No ${missing} cover recorded`,
      metrics,
      note: `If you have ${missing} cover, add it. If not, it is the next gap to close.${missing === 'term life' ? depNote : ''}`,
      next,
    };
  }

  if (f.profile && healthSum < r.healthCoverMinimum) {
    return {
      ...base,
      status: 'watch',
      headline: 'Health cover looks low',
      metrics,
      note: `Your health cover is ${fmt(healthSum)}. A common minimum today is ${fmt(r.healthCoverMinimum)}, because hospital bills are rising.`,
      next,
    };
  }
  if (!termRequired) {
    return { ...base, status: 'good', headline: 'Your health cover looks right', metrics };
  }

  const annual = f.avgIncome * 12;
  if (annual <= 0 || f.thin) {
    return {
      ...base,
      status: 'watch',
      headline: 'Cover recorded, but I cannot size it yet',
      metrics,
      note: `I need your income to check whether term cover is enough. Log your income transactions.${depNote}`,
      next,
    };
  }
  const target = annual * r.termCoverMultiple;
  const status: Status = termSum >= target ? 'good' : 'watch';
  return {
    ...base,
    status,
    headline: status === 'good' ? 'Health and term cover look right' : 'Term cover is below the usual target',
    metrics,
    note:
      status === 'good'
        ? undefined
        : `Term cover is ${fmt(termSum)}. ${r.termCoverMultiple}x your yearly income would be ${fmt(target)}.${depNote}`,
    next: status === 'good' ? undefined : next,
  };
}
