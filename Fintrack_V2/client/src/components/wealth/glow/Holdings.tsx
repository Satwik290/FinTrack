'use client';
import { useState } from 'react';
import { useDeleteAsset, useDeleteMFHolding, useDeleteStock } from '@/hooks/usewealth';
import { formatPct } from '@/lib/format';
import { GROUP_LABEL, groupOf } from '@/lib/wealth/groups';
import { filterRows, type Filter, type Row } from '@/lib/wealth/rows';
import { useMoney } from './useMoney';

const CHIPS: [Filter, string][] = [['all', 'All'], ['stocks', 'Stocks'], ['funds', 'Funds'], ['crypto', 'Crypto'], ['home', 'Added by you']];
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const signed = (n: number) => `${n < 0 ? '−' : '+'}${formatPct(Math.abs(n))}`;

function Holding({ row, open, onToggle, total }: { row: Row; open: boolean; onToggle: () => void; total: number }) {
  const m = useMoney();
  const stock = useDeleteStock(), fund = useDeleteMFHolding(), asset = useDeleteAsset();
  const del = row.deleteAs === 'stock' ? stock : row.deleteAs === 'fund' ? fund : asset;
  const units = row.price ? row.value / row.price : 0;
  const group = groupOf(row);
  return (
    <li>
      <button type="button" className="wg-hrow" aria-expanded={open} onClick={onToggle}>
        <span className="wg-hname"><i className={`wg-dot wg-g-${group}`} aria-hidden /><span>{row.name}</span></span>
        <span className="wg-htype">{GROUP_LABEL[group]}</span>
        <span className="wg-hpaid">{row.invested !== null && <><span className="wg-sr">Paid </span>{m(row.invested)}</>}</span>
        <span className={`wg-hpct${(row.pct ?? 0) < 0 ? ' is-loss' : ''}`}>{row.pct !== null && <>{signed(row.pct)}<span className="wg-sr"> since bought</span></>}</span>
        <b>{m(row.value)}</b>
      </button>
      {open && (
        <div className="wg-hmore">
          <dl>
            {row.kind !== 'home' && <div><dt>Holding</dt><dd>{row.sub}</dd></div>}
            {row.invested !== null && units > 0 && <div><dt>Bought at</dt><dd>{m(row.invested / units)}</dd></div>}
            {row.pnl !== null && <div><dt>{row.pnl < 0 ? 'Down by' : 'Up by'}</dt><dd>{m(Math.abs(row.pnl))}</dd></div>}
            {total > 0 && <div><dt>Share of what you own</dt><dd>{formatPct((row.value / total) * 100)}</dd></div>}
            {row.checkedAt && <div><dt>Price checked</dt><dd>{when(row.checkedAt)}</dd></div>}
          </dl>
          <button type="button" className="wg-btn is-quiet" disabled={del.isPending} onClick={() => window.confirm(`Remove ${row.name}?`) && del.mutate(row.id)}>Remove</button>
        </div>
      )}
    </li>
  );
}

export function Holdings({ rows, filter, onFilter, total, onAdd }: { rows: Row[]; filter: Filter; onFilter: (f: Filter) => void; total: number; onAdd: () => void }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = filterRows(rows, filter);
  return (
    <section className="wg-card wg-list" id="wg-list">
      <div className="wg-head">
        <h2>Everything you own</h2>
        <div className="wg-chips" role="group" aria-label="Show">{CHIPS.map(([f, l]) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => onFilter(f)}>{l}</button>)}</div>
      </div>
      {shown.length ? (
        <>
          <div className="wg-hrow wg-hcols" aria-hidden><span>Name</span><span className="wg-htype">Type</span><span className="wg-hpaid">Paid</span><span className="wg-hpct">Since bought</span><span>Worth now</span></div>
          <ul>{shown.map((r) => <Holding key={r.id} row={r} open={openId === r.id} onToggle={() => setOpenId(openId === r.id ? null : r.id)} total={total} />)}</ul>
        </>
      ) : (
        <div className="wg-quiet"><p>Nothing here yet.</p><button type="button" className="wg-btn is-quiet" onClick={onAdd}>Add something</button></div>
      )}
    </section>
  );
}
