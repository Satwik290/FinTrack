'use client';
import { useDashboardStore } from '@/hooks/useDashboard';
import { formatMoney, formatPct } from '@/lib/format';
import { movers, type Row } from '@/lib/wealth/rows';
import type { AllocationSlice, WealthSummary } from '@/hooks/usewealth';

export function Breakdown({ allocation }: { allocation: AllocationSlice[] }) {
  const total = allocation.reduce((t, a) => t + a.value, 0);
  if (!total) return null;
  const sorted = [...allocation].sort((a, b) => b.value - a.value);
  const top = sorted.slice(0, 4);
  const rest = sorted.slice(4).reduce((t, a) => t + a.value, 0);
  const slices = [...top.map((a, i) => ({ label: a.label, value: a.value, cls: `wp-hatch-${i + 1}` })), ...(rest ? [{ label: 'Other', value: rest, cls: 'wp-hatch-0' }] : [])];
  return (
    <section className="wp-box">
      <h4>The breakdown</h4>
      <div className="wp-stack" role="img" aria-label={slices.map((s) => `${s.label} ${Math.round((s.value / total) * 100)}%`).join(', ')}>
        {slices.map((s) => <i key={s.label} className={s.cls} style={{ width: `${(s.value / total) * 100}%` }} />)}
      </div>
      <div className="wp-leg">{slices.map((s) => <span key={s.label}><i className={s.cls} />{s.label} {Math.round((s.value / total) * 100)}%</span>)}</div>
    </section>
  );
}

function Mover({ r, up }: { r: Row; up: boolean }) {
  return (
    <div className="wp-mover">
      <span className={`arrow ${up ? 'wp-up' : 'wp-dn'}`} aria-hidden>{up ? '↗' : '↘'}</span>
      <span><b>{r.symbol}</b><small>since you bought</small></span>
      <span className={`pct wp-mono ${up ? 'wp-up' : 'wp-dn'}`}>{formatPct(r.pct!, true)}</span>
    </div>
  );
}

export function Rail({ s, rows, variant }: { s: WealthSummary; rows: Row[]; variant: 'desktop' | 'phone' }) {
  const { isMasked } = useDashboardStore();
  const m = (n: number) => formatMoney(n, { masked: isMasked });
  const mv = movers(rows);
  const list = [...mv.up.map((r) => ({ r, up: true })), ...(mv.down ? [{ r: mv.down, up: false }] : [])];
  const gain = s.totalPnl ?? 0;
  const quote = variant === 'phone' ? (
    <section className="wp-box">
      <h4>Net worth <span>one reader</span></h4>
      <div className="wp-big wp-mono">{m(s.netWorth)}</div>
      <div className={`wp-mono ${gain >= 0 ? 'wp-up' : 'wp-dn'}`} style={{ fontSize: 13 }}>{gain >= 0 ? '▲' : '▼'} {m(Math.abs(gain))} on investments ({formatPct(s.totalPnlPct ?? 0, true)})</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 12 }}>
        {[['You own', s.totalAssets], ['You owe', s.totalLiabilities], ['Insured', s.totalInsuranceCoverage]].map(([k, v]) => (
          <div key={k as string} style={{ border: '1px solid var(--wp-ink)', padding: '8px 8px' }}>
            <div style={{ fontSize: 11, color: 'var(--wp-muted)' }}>{k}</div>
            <div className="wp-mono" style={{ fontSize: 13, fontWeight: 600 }}>{formatMoney(v as number, { compact: true, masked: isMasked })}</div>
          </div>
        ))}
      </div>
    </section>
  ) : (
    <section className="wp-box">
      <h4>Net worth <span>one reader</span></h4>
      <div className="wp-big wp-mono">{m(s.netWorth)}</div>
      <div className={`wp-mono ${gain >= 0 ? 'wp-up' : 'wp-dn'}`} style={{ fontSize: 13, marginBottom: 8 }}>{gain >= 0 ? '▲' : '▼'} {m(Math.abs(gain))} on investments ({formatPct(s.totalPnlPct ?? 0, true)})</div>
      <div className="wp-row"><span>You own</span><b className="wp-mono">{m(s.totalAssets)}</b></div>
      <div className="wp-row"><span>You owe</span><b className="wp-mono">{m(s.totalLiabilities)}</b></div>
      <div className="wp-row"><span>Insured for (all policies)</span><b className="wp-mono">{m(s.totalInsuranceCoverage)}</b></div>
    </section>
  );
  return (
    <aside className="wp-rail">
      {quote}
      {list.length > 0 && (
        <section className="wp-box">
          <h4>Movers</h4>
          {variant === 'phone'
            ? <div className="wp-snaprow">{list.map(({ r, up }) => <Mover key={r.id} r={r} up={up} />)}</div>
            : list.map(({ r, up }) => <Mover key={r.id} r={r} up={up} />)}
        </section>
      )}
      {variant === 'desktop' && <Breakdown allocation={s.allocation ?? []} />}
    </aside>
  );
}
