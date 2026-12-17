import type { WealthSummary, ManualAsset } from '../../hooks/usewealth.ts';

export type Kind = 'stock' | 'crypto' | 'fund' | 'home';
export type Filter = 'all' | 'stocks' | 'funds' | 'crypto' | 'home';
export interface Row {
  id: string; kind: Kind; symbol: string; name: string; sub: string;
  value: number; invested: number | null; pnl: number | null; pct: number | null;
  price: number | null; checkedAt: string | null; schemeCode?: string;
  deleteAs: 'stock' | 'fund' | 'asset';
}

export function toRows(s: WealthSummary): Row[] {
  const rows: Row[] = [
    ...(s.stockHoldings ?? []).map((h): Row => ({
      id: h.id, kind: h.exchange === 'CRYPTO' ? 'crypto' : 'stock', symbol: h.ticker, name: h.companyName,
      sub: `${h.companyName} · ${h.exchange} · ${h.quantity}`, value: h.currentValue,
      invested: h.investedAmount, pnl: h.pnl, pct: h.investedAmount ? h.pnlPct : null,
      price: h.currentPrice, checkedAt: h.priceLastUpdated ?? null, deleteAs: 'stock',
    })),
    ...(s.mfHoldings ?? []).map((h): Row => ({
      id: h.id, kind: 'fund', symbol: h.schemeName.split(/\s+/).slice(0, 2).join(' '), name: h.schemeName,
      sub: [`${h.fundHouse ?? ''} ${h.category ?? ''}`.trim() || `${h.units} units`, h.isSIP && h.sipDay ? `SIP on the ${h.sipDay}th` : ''].filter(Boolean).join(' · '), value: h.currentValue,
      invested: h.investedAmount, pnl: h.pnl, pct: h.investedAmount ? h.pnlPct : null,
      price: h.currentNAV, checkedAt: h.navLastUpdated ?? null, schemeCode: h.schemeCode, deleteAs: 'fund',
    })),
    ...(s.assets ?? []).map((a): Row => ({
      id: a.id, kind: 'home', symbol: a.name, name: a.name, sub: a.type, value: a.currentValueInCents / 100,
      invested: null, pnl: null, pct: null, price: null, checkedAt: null, deleteAs: 'asset',
    })),
  ];
  return rows.sort((a, b) => b.value - a.value);
}

const KIND_OF: Record<Exclude<Filter, 'all'>, Kind> = { stocks: 'stock', funds: 'fund', crypto: 'crypto', home: 'home' };
export const filterRows = (rows: Row[], f: Filter) => (f === 'all' ? rows : rows.filter((r) => r.kind === KIND_OF[f]));

export function movers(rows: Row[]): { up: Row[]; down: Row | null } {
  const withPct = rows.filter((r) => r.pct !== null);
  const up = withPct.filter((r) => r.pct! > 0).sort((a, b) => b.pct! - a.pct!).slice(0, 2);
  const down = withPct.filter((r) => r.pct! < 0).sort((a, b) => a.pct! - b.pct!)[0] ?? null;
  return { up, down };
}

// Spec §6 cash rule: a Fixed Deposit, or a name that says cash / savings / bank.
export const isCash = (a: Pick<ManualAsset, 'type' | 'name'>) =>
  a.type === 'Fixed Deposit' || /\b(cash|savings?|bank)\b/i.test(a.name);
