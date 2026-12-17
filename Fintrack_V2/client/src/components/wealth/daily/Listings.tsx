'use client';
import { useState } from 'react';
import { filterRows, type Filter, type Row } from '@/lib/wealth/rows';
import { HoldingRow } from './HoldingRow';

const CHIPS: [Filter, string][] = [['all', 'All'], ['stocks', 'Stocks'], ['funds', 'Funds'], ['crypto', 'Crypto'], ['home', 'Home']];

interface Props { rows: Row[]; filter: Filter; onFilter: (f: Filter) => void; variant: 'desktop' | 'phone'; totalAssets: number; onAdd?: () => void }

export function Listings({ rows, filter, onFilter, variant, totalAssets, onAdd }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const list = (rs: Row[], line: boolean) => rs.map((r) => (
    <HoldingRow key={r.id} row={r} open={openId === r.id} onToggle={() => setOpenId(openId === r.id ? null : r.id)} totalAssets={totalAssets} showLine={line} />
  ));
  const empty = (
    <p className="wp-p">Nothing here yet. {onAdd && <button type="button" className="wp-link" onClick={onAdd}>Add something</button>}</p>
  );
  if (variant === 'phone') {
    const shown = filterRows(rows, filter);
    return (
      <div>
        <div className="wp-chips" role="group" aria-label="Filter holdings">
          {CHIPS.map(([f, l]) => <button key={f} type="button" className="wp-chip" aria-pressed={filter === f} onClick={() => onFilter(f)}>{l}</button>)}
        </div>
        {shown.length ? list(shown, true) : empty}
      </div>
    );
  }
  const stocks = rows.filter((r) => r.kind === 'stock' || r.kind === 'crypto');
  const funds = rows.filter((r) => r.kind === 'fund');
  const home = rows.filter((r) => r.kind === 'home');
  return (
    <>
      <section className="wp-col" id="wp-stocks">
        <h5 className="wp-sec">Stocks <small>{stocks.length}</small></h5>
        {stocks.length ? list(stocks, false) : empty}
      </section>
      <section className="wp-col" id="wp-funds">
        <h5 className="wp-sec">Funds <small>{funds.length}</small></h5>
        {funds.length ? list(funds, false) : empty}
        <h5 className="wp-sec" style={{ marginTop: 18 }}>At home <small>{home.length}</small></h5>
        {home.length ? list(home, false) : empty}
      </section>
    </>
  );
}
