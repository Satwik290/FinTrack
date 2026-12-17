import type { WealthSummary } from '../../hooks/usewealth.ts';

export interface Note { n: 1 | 2 | 3; at: string; label: string; amount: number; tone: 'ink' | 'spot' }

export function chartNotes(s: WealthSummary, from: Date, to: Date): Note[] {
  const two = (name: string) => name.split(/\s+/).slice(0, 2).join(' ');
  const all: Omit<Note, 'n'>[] = [
    ...(s.liabilities ?? []).map((l) => ({ at: l.createdAt, label: `${l.loanName} taken`, amount: l.totalPrincipalInCents / 100, tone: 'spot' as const })),
    ...(s.assets ?? []).map((a) => ({ at: a.createdAt, label: `Added ${a.name}`, amount: a.currentValueInCents / 100, tone: 'ink' as const })),
    ...(s.mfHoldings ?? []).map((m) => ({ at: m.investedAt as string, label: `Bought ${two(m.schemeName)}`, amount: m.investedAmount, tone: 'ink' as const })),
  ];
  return all
    .filter((x) => x.at && new Date(x.at) >= from && new Date(x.at) <= to)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3)
    .sort((a, b) => +new Date(a.at) - +new Date(b.at))
    .map((x, i) => ({ ...x, n: (i + 1) as 1 | 2 | 3 }));
}
