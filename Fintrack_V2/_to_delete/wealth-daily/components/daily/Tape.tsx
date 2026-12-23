'use client';
import { useState } from 'react';
import { useDashboardStore } from '@/hooks/useDashboard';
import { formatMoney, formatPct } from '@/lib/format';
import type { Row } from '@/lib/wealth/rows';
import type { Liability } from '@/hooks/usewealth';

export function Tape({ rows, loans = [] }: { rows: Row[]; loans?: Liability[] }) {
  const [paused, setPaused] = useState(false);
  const { isMasked } = useDashboardStore();
  const m = (n: number) => formatMoney(n, { masked: isMasked });
  if (!rows.length && !loans.length) return null;
  const market = rows.filter((r) => r.kind !== 'home');
  const home = rows.filter((r) => r.kind === 'home');
  const items = [
    ...market.map((r) => (
      <span className="wp-tk wp-mono" key={r.id}>
        <b>{r.symbol}</b>{r.price !== null && m(r.price)}
        {r.pct !== null && <span className={r.pct >= 0 ? 'u' : 'd'}>{r.pct >= 0 ? '▲' : '▼'} {formatPct(Math.abs(r.pct))}</span>}
      </span>
    )),
    ...home.map((r) => <span className="wp-tk wp-mono" key={r.id}><b>{r.symbol}</b>{m(r.value)}</span>),
    ...loans.map((l) => <span className="wp-tk wp-mono" key={l.id}><b>{l.loanName}</b>{m(l.remainingBalanceInCents / 100)} left</span>),
  ];
  return (
    <div className={`wp-tape${paused ? ' is-paused' : ''}`} role="region" aria-label="Your holdings ticker">
      <div className="wp-tape-view">
      <div className="wp-tape-run">
        <span style={{ display: 'inline-flex' }}>{items}</span>
        <span style={{ display: 'inline-flex' }} aria-hidden>{items}</span>
      </div>
      </div>
      <button type="button" className="wp-tape-btn" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
        {paused ? 'Play ticker' : 'Pause ticker'}
      </button>
    </div>
  );
}
