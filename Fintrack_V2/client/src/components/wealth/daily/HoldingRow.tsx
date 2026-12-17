'use client';
import { useEffect, useRef, useState } from 'react';
import { useDashboardStore } from '@/hooks/useDashboard';
import { useDeleteAsset, useDeleteMFHolding, useDeleteStock, useMFNavHistory } from '@/hooks/usewealth';
import { formatMoney, formatPct } from '@/lib/format';
import type { Row } from '@/lib/wealth/rows';

const hm = (iso: string) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function Line({ pts, up }: { pts: number[]; up: boolean }) {
  if (pts.length < 2) return null;
  const lo = Math.min(...pts), hi = Math.max(...pts), r = hi - lo || 1;
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${((i / (pts.length - 1)) * 100).toFixed(1)} ${(16 - ((v - lo) / r) * 14).toFixed(1)}`).join(' ');
  return <svg className="spark" viewBox="0 0 100 18" preserveAspectRatio="none" aria-hidden><path d={d} fill="none" stroke={up ? 'var(--wp-up)' : 'var(--wp-down)'} strokeWidth="1.4" vectorEffect="non-scaling-stroke" /></svg>;
}

function FundLine({ code, up, wanted }: { code: string; up: boolean; wanted: boolean }) {
  const { data } = useMFNavHistory(wanted ? code : '', '1Y');
  return <Line pts={(data ?? []).map((p) => p.nav)} up={up} />;
}

interface Props { row: Row; open: boolean; onToggle: () => void; totalAssets: number; showLine?: boolean }

export function HoldingRow({ row, open, onToggle, totalAssets, showLine }: Props) {
  const { isMasked } = useDashboardStore();
  const m = (n: number) => formatMoney(n, { masked: isMasked });
  const delStock = useDeleteStock(), delFund = useDeleteMFHolding(), delAsset = useDeleteAsset();
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!showLine || row.kind !== 'fund' || !ref.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: '120px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [showLine, row.kind]);
  const up = (row.pct ?? 0) >= 0;
  const remove = () => {
    if (!window.confirm(`Remove ${row.name}?`)) return;
    (row.deleteAs === 'stock' ? delStock : row.deleteAs === 'fund' ? delFund : delAsset).mutate(row.id);
  };
  const line = !showLine ? null
    : row.kind === 'fund' && row.schemeCode ? <FundLine code={row.schemeCode} up={up} wanted={seen || open} />
    : row.kind === 'stock' || row.kind === 'crypto' ? (row.invested && row.price && row.value ? <Line pts={[row.invested / (row.value / row.price), row.price]} up={up} /> : null)
    : null;
  return (
    <div className="wp-hold" ref={ref}>
      <button type="button" aria-expanded={open} onClick={onToggle}>
        <span><b>{row.symbol}</b><br /><small>{row.sub}</small></span>
        <span style={{ textAlign: 'right' }} className="wp-mono">
          {m(row.value)}<br />
          {row.pct !== null && <small className={up ? 'wp-up' : 'wp-dn'}>{up ? '▲' : '▼'} {formatPct(Math.abs(row.pct))}</small>}
        </span>
        {line}
      </button>
      {open && (
        <div>
          <dl>
            {row.kind !== 'home' && row.invested !== null && row.price !== null && <><dt>Bought at</dt><dd className="wp-mono">{m(row.invested / Math.max(1e-9, row.value / row.price))}</dd></>}
            {row.pnl !== null && <><dt>{row.pnl >= 0 ? 'Up by' : 'Down by'}</dt><dd className="wp-mono">{m(Math.abs(row.pnl))}</dd></>}
            {totalAssets > 0 && <><dt>Share of you</dt><dd className="wp-mono">{formatPct((row.value / totalAssets) * 100)}</dd></>}
            {row.checkedAt && <><dt>Price checked</dt><dd>{hm(row.checkedAt)}</dd></>}
          </dl>
          <button type="button" className="wp-link" onClick={remove}>Remove</button>
        </div>
      )}
    </div>
  );
}
