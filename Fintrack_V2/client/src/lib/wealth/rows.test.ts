/* eslint-disable @typescript-eslint/no-explicit-any */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toRows, filterRows, movers, isCash } from './rows.ts';
import type { Row } from './rows.ts';

const stock = (o: object) => ({ id: 's', ticker: 'INFY', exchange: 'NSE', companyName: 'Infosys', quantity: 10, avgBuyPrice: 100, currentPrice: 120, investedAmount: 1000, currentValue: 1200, pnl: 200, pnlPct: 20, priceLastUpdated: '2026-12-17T08:00:00Z', ...o });
const summary: any = {
  stockHoldings: [stock({}), stock({ id: 'u', ticker: 'AAPL', exchange: 'US', currentValue: 900 }), stock({ id: 'c', ticker: 'BTC', exchange: 'CRYPTO', currentValue: 500 })],
  mfHoldings: [{ id: 'm', schemeCode: '1', schemeName: 'Parag Parikh Flexi Cap Fund', currentNAV: 75, units: 10, investedAmount: 600, currentValue: 750, pnl: 150, pnlPct: 25, navLastUpdated: '2026-12-17T08:00:00Z' }],
  assets: [{ id: 'a', name: 'Gold', type: 'Gold', quantity: 1, currentValueInCents: 250000 }],
};
const rows = toRows(summary);

test('toRows maps kinds and sorts by value desc', () => {
  assert.deepEqual(rows.map((r) => r.kind), ['home', 'stock', 'stock', 'fund', 'crypto']);
  assert.ok(rows.every((r, i) => i === 0 || rows[i - 1].value >= r.value));
});

test('fund and home rows', () => {
  const f = rows.find((r) => r.kind === 'fund')!;
  assert.equal(f.symbol, 'Parag Parikh');
  assert.equal(f.price, 75);
  const h = rows.find((r) => r.kind === 'home')!;
  assert.equal(h.value, 2500);
  assert.equal(h.pct, null);
});

test('pct is null when nothing invested', () => {
  const r = toRows({ ...summary, stockHoldings: [stock({ investedAmount: 0, pnlPct: 0 })], mfHoldings: [], assets: [] });
  assert.equal(r[0].pct, null);
});

test('filterRows', () => {
  assert.deepEqual(filterRows(rows, 'stocks').map((r) => r.kind), ['stock', 'stock']);
  assert.equal(filterRows(rows, 'all').length, rows.length);
});

test('movers', () => {
  const mk = (id: string, pct: number | null): Row => ({ id, kind: 'stock', symbol: id, name: id, sub: '', value: 1, invested: 1, pnl: 0, pct, price: 1, checkedAt: null, deleteAs: 'stock' });
  const m = movers([mk('a', 5), mk('b', 9), mk('c', 1), mk('z', 0), mk('n', null), mk('d', -3), mk('e', -8)]);
  assert.deepEqual(m.up.map((r) => r.id), ['b', 'a']);
  assert.equal(m.down?.id, 'e');
  assert.equal(movers([mk('z', 0)]).down, null);
});

test('isCash', () => {
  for (const [n, t] of [['x', 'Fixed Deposit'], ['Savings account', 'Other'], ['Cash', 'Other'], ['HDFC bank', 'Other']]) assert.equal(isCash({ name: n, type: t } as any), true);
  for (const n of ['Gold', 'Property']) assert.equal(isCash({ name: n, type: n } as any), false);
});
