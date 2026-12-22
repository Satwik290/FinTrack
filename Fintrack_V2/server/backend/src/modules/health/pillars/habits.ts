import type { Facts, Pillar, Rules, Status } from '../health.types';

const base = { id: 'habits', name: 'Habits and hygiene', advisor: 'CA' } as const;
const SCAM = 'Scam safety: no bank or tax office will ask for your OTP or PIN.';
const KEY_DOCS = ['will', 'insurance', 'tax'] as const;

export function checkHabits(f: Facts, r: Rules): Pillar {
  if (f.documentKinds.length === 0 && f.snapshotAgeDays === null) {
    return {
      ...base,
      status: 'nodata',
      headline: 'Nothing recorded yet',
      metrics: [],
      note: SCAM,
      dataNeeded: ['Where your will, insurance and tax papers are kept', 'A net-worth snapshot (opens with Wealth)'],
      next: { label: 'Record where your papers are', kind: 'open', target: '/settings?tab=records' },
    };
  }

  const stale = f.snapshotAgeDays !== null && f.snapshotAgeDays > r.snapshotStaleDays;
  // Missing papers only count once the user has started recording them.
  const missing = f.documentKinds.length === 0 ? [] : KEY_DOCS.filter((k) => !f.documentKinds.includes(k));
  if (!stale && f.documentKinds.length === 0) {
    return {
      ...base,
      status: 'nodata',
      headline: 'Record where your papers are',
      metrics: [{ label: 'Net worth last recorded', value: `${f.snapshotAgeDays} days ago` }],
      note: SCAM,
      dataNeeded: ['Where your will, insurance and tax papers are kept'],
      next: { label: 'Record where your papers are', kind: 'open', target: '/settings?tab=records' },
    };
  }
  const status: Status = stale || missing.length > 0 ? 'watch' : 'good';
  const notes = [
    stale ? `Your net worth was last recorded ${f.snapshotAgeDays} days ago. Open Wealth to refresh it.` : '',
    missing.length > 0 ? `Note where your ${missing.join(', ')} papers are kept, so family can find them.` : '',
    SCAM,
  ].filter(Boolean);

  return {
    ...base,
    status,
    headline: status === 'good' ? 'Your money habits look tidy' : 'A few habits to tidy',
    metrics: [
      { label: 'Net worth last recorded', value: f.snapshotAgeDays === null ? 'Never' : `${f.snapshotAgeDays} days ago` },
      { label: 'Key papers noted', value: `${KEY_DOCS.length - missing.length} of ${KEY_DOCS.length}` },
    ],
    note: notes.join(' '),
    next: status === 'good' ? undefined : { label: 'Record where your papers are', kind: 'open', target: '/settings?tab=records' },
  };
}
