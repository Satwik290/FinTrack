import { isCash, type Row } from './rows.ts';

export type Group = 'property' | 'funds' | 'cash' | 'shares' | 'other';
export const GROUP_LABEL: Record<Group, string> = { property: 'Property', funds: 'Funds', cash: 'Cash and gold', shares: 'Shares and crypto', other: 'Other' };

export function groupOf(row: Row): Group {
  if (row.kind === 'fund') return 'funds';
  if (row.kind === 'stock' || row.kind === 'crypto') return 'shares';
  if (row.sub === 'Property') return 'property'; // a manual row's sub is its type
  return row.sub === 'Gold' || isCash({ type: row.sub, name: row.name }) ? 'cash' : 'other';
}

export function groupRows(rows: Row[]): { group: Group; label: string; value: number; pct: number }[] {
  const total = rows.reduce((s, r) => s + r.value, 0);
  if (total <= 0) return [];
  return (Object.keys(GROUP_LABEL) as Group[])
    .map((group) => ({ group, label: GROUP_LABEL[group], value: rows.reduce((s, r) => s + (groupOf(r) === group ? r.value : 0), 0) }))
    .filter((g) => g.value > 0)
    .sort((a, b) => b.value - a.value)
    .map((g) => ({ ...g, pct: (g.value / total) * 100 }));
}
