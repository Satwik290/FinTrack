/* eslint-disable @typescript-eslint/no-explicit-any */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildEdition, candidates } from './edition.ts';

const stock = (o: object = {}) => ({ id: 's', ticker: 'INFY', exchange: 'NSE', companyName: 'Infosys', quantity: 10, avgBuyPrice: 100, currentPrice: 120, investedAmount: 1000, currentValue: 1200, pnl: 200, pnlPct: 20, ...o });
const empty: any = { netWorth: 0, totalAssets: 0, totalLiabilities: 0, totalPnl: 0, totalPnlPct: 0, allocation: [], stockHoldings: [], mfHoldings: [], assets: [], liabilities: [], insurancePolicies: [], totalInsuranceCoverage: 0, hlvMetrics: { requiredCoverage: 0, gap: 0 } };
const money = (n: number) => '₹' + Math.round(n);
const kinds = (s: any) => candidates(s, money).map((c) => c.kind);
const loan = { loanName: 'Car loan', totalPrincipalInCents: 80000000, remainingBalanceInCents: 64000000, interestRate: 9.1, emiInCents: 1660000, createdAt: '2026-03-10' };
const rich: any = { ...empty, netWorth: 5e5, totalAssets: 6e5, totalPnlPct: 12, totalPnl: 2000, stockHoldings: [stock(), stock({ id: 'l', ticker: 'LOSS', currentValue: 800, pnl: -200, pnlPct: -20 })], assets: [{ id: 'c', name: 'Savings account', type: 'Other', currentValueInCents: 20000000, createdAt: '2026-01-01' }], liabilities: [loan], mfHoldings: [{ id: 'm', schemeName: 'Parag Parikh Flexi', schemeCode: '1', isSIP: true, sipDay: 5, sipAmount: 5000, investedAmount: 100, currentValue: 101, pnlPct: 1, pnl: 1, currentNAV: 1, units: 1 }] };

test('empty gives fallback only', () => {
  assert.deepEqual(kinds(empty), ['fallback']);
  assert.match(candidates(empty, money)[0].lead, /first edition/i);
});
test('candidates need their data', () => {
  assert.ok(kinds({ ...empty, stockHoldings: [stock()] }).includes('mover'));
  assert.ok(kinds({ ...empty, liabilities: [loan] }).includes('debt'));
  assert.ok(kinds({ ...empty, stockHoldings: [stock({ exchange: 'CRYPTO' })] }).includes('crypto'));
  assert.ok(kinds({ ...empty, assets: rich.assets }).includes('cash'));
  const life = { insurancePolicies: [{ type: 'TERM_LIFE', sumInsured: 1e6, isActive: true }], hlvMetrics: { requiredCoverage: 5e6, gap: 0 } };
  assert.ok(kinds({ ...empty, ...life }).includes('cover'));
  assert.ok(!kinds({ ...empty, insurancePolicies: [{ type: 'HEALTH', sumInsured: 1e6, isActive: true }], hlvMetrics: { requiredCoverage: 5e6, gap: 0 } }).includes('cover'));
});
test('deterministic and varied', () => {
  const o = (k: string) => ({ seedKey: k, date: new Date(2026, 11, 17), money });
  assert.deepEqual(buildEdition(rich, o('u:1')), buildEdition(rich, o('u:1')));
  const seen = new Set(Array.from({ length: 30 }, (_, i) => buildEdition(rich, o('u:' + i)).story.kind));
  assert.ok(seen.size >= 2);
});
test('mover weighted about twice', () => {
  const s = { ...empty, stockHoldings: [stock()], liabilities: [loan], assets: rich.assets };
  const c: Record<string, number> = {};
  for (let i = 0; i < 600; i++) { const k = buildEdition(s, { seedKey: 'k' + i, date: new Date(2026, 11, 17), money }).story.kind; c[k] = (c[k] ?? 0) + 1; }
  const r = c.mover / c.debt;
  assert.ok(r > 1.5 && r < 2.6, String(r));
});
test('edition number is day of year', () => {
  const n = (d: Date) => buildEdition(empty, { seedKey: 'x', date: d, money }).no;
  assert.equal(n(new Date(2026, 11, 17)), 351);
  assert.equal(n(new Date(2026, 0, 1)), 1);
});
test('ads', () => {
  const a = buildEdition(rich, { seedKey: 'a', date: new Date(2026, 11, 17), money }).ads;
  assert.equal(a.length, 3);
  assert.equal(new Set(a.map((x) => x.tag)).size, 3);
  assert.deepEqual(buildEdition(empty, { seedKey: 'a', date: new Date(2026, 11, 17), money }).ads, []);
});
test('masked edition has no currency sign', () => {
  for (let i = 0; i < 40; i++) {
    const e = buildEdition(rich, { seedKey: 'm' + i, date: new Date(2026, 11, 17), money: () => '••••' });
    assert.ok(!/[₹$€]/.test(JSON.stringify(e)));
  }
});
test('weather', () => {
  const w = (s: any) => candidates(s, money)[0].weather.word;
  assert.equal(w({ ...empty, stockHoldings: [stock()], totalPnlPct: 15 }), 'bright');
  assert.equal(w({ ...empty, stockHoldings: [stock()], totalPnlPct: 5 }), 'calm');
  assert.equal(w({ ...empty, liabilities: [loan] }), 'clearing');
  assert.equal(w({ ...empty, stockHoldings: [stock({ exchange: 'CRYPTO', pnlPct: -1, pnl: -1 })] }), 'gusty');
  assert.equal(w({ ...empty, assets: rich.assets }), 'calm');
});

test('ads never contradict each other or say today', () => {
  const s: any = { ...empty, stockHoldings: [stock({ id: 'a', ticker: 'AAA', pnlPct: -20, pnl: -200, currentValue: 800 })], liabilities: [loan] };
  for (let i = 0; i < 40; i++) {
    const ads = buildEdition(s, { seedKey: 'z' + i, date: new Date(2026, 11, 17), money }).ads;
    assert.ok(!(ads.some((a) => a.tag === 'Lost & found') && ads.some((a) => a.tag === 'Notice')));
    assert.ok(!/today/i.test(JSON.stringify(ads)));
  }
});
