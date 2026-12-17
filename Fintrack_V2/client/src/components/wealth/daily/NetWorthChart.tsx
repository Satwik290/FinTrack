'use client';
import { useId, useState } from 'react';
import { useDashboardStore } from '@/hooks/useDashboard';
import { formatMoney } from '@/lib/format';
import { chartGeometry } from '@/lib/wealth/chart';
import type { Note } from '@/lib/wealth/notes';
import type { HistoryPoint } from '@/hooks/useWealthHistory';

interface Props { history: HistoryPoint[]; now: number; notes: Note[]; variant: 'desktop' | 'phone' }

export function NetWorthChart({ history, now, notes: allNotes, variant }: Props) {
  const { isMasked } = useDashboardStore();
  const id = useId().replace(/:/g, '');
  const [active, setActive] = useState<number | null>(null);
  const [nowMs] = useState(() => Date.now());
  const phone = variant === 'phone';
  const W = phone ? 280 : 760, H = phone ? 120 : 280, L = phone ? 0 : 56, R = phone ? 8 : 12;
  const m = (n: number, compact = true) => formatMoney(n, { compact, masked: isMasked });

  const pts = [...history.map((h) => ({ t: new Date(h.timestamp).getTime(), v: h.netWorth })), { t: nowMs, v: now }];
  const g = chartGeometry(pts, W - L - R, H - (phone ? 0 : 22));
  if (!g) return <div className="wp-empty">Your chart starts next month</div>;

  const plotH = H - (phone ? 0 : 22);
  const yAt = (t: number) => {
    let best = 0;
    pts.forEach((p, i) => { if (Math.abs(p.t - t) < Math.abs(pts[best].t - t)) best = i; });
    return g.ys[best];
  };
  const xAt = (t: number) => ((t - pts[0].t) / (pts[pts.length - 1].t - pts[0].t)) * (W - L - R);
  const last = g.xs.length - 1;
  const first = new Date(pts[0].t), end = new Date(pts[last].t);
  const label = isMasked
    ? 'Net worth over the last 12 months'
    : `Net worth over the last 12 months, from ${m(pts[0].v)} to ${m(pts[last].v)}`;
  const notes = allNotes.filter((n) => new Date(n.at).getTime() >= pts[0].t);
  const loanNote = notes.find((n) => n.tone === 'spot');
  const months = [0, 1, 2, 3, 4].map((k) => new Date(pts[0].t + ((pts[last].t - pts[0].t) * k) / 4));

  return (
    <figure className="wp-fig" style={{ margin: '18px 0 6px' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        <defs>
          <pattern id={`${id}h`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="var(--wp-ink)" strokeWidth="1" /></pattern>
          <pattern id={`${id}r`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="5" stroke="var(--wp-spot)" strokeWidth="1.2" /></pattern>
        </defs>
        {!phone && g.ticks.map((k) => (
          <g key={k.v}>
            <line x1={L} x2={W - R} y1={k.y} y2={k.y} stroke="var(--wp-hair)" strokeDasharray="3 4" />
            <text x={L - 8} y={k.y + 4} textAnchor="end" fontSize="11" fill="var(--wp-muted)" className="wp-mono">{m(k.v)}</text>
          </g>
        ))}
        <g transform={`translate(${L} 0)`}>
          {loanNote && <rect x={Math.max(0, xAt(new Date(loanNote.at).getTime()) - 12)} y="0" width="24" height={plotH} fill={`url(#${id}r)`} opacity=".35" />}
          <path d={g.area} fill={`url(#${id}h)`} opacity=".35" />
          <path d={g.path} fill="none" stroke="var(--wp-ink)" strokeWidth={phone ? 2 : 2.4} strokeLinejoin="round" />
          {notes.map((n) => {
            const x = xAt(new Date(n.at).getTime()), y = yAt(new Date(n.at).getTime());
            const c = n.tone === 'spot' ? 'var(--wp-spot)' : 'var(--wp-ink)';
            return phone ? (
              <g key={n.n}>
                <circle cx={x} cy={y} r={active === n.n ? 9 : 7} fill="var(--wp-paper)" stroke={c} strokeWidth={active === n.n ? 2.5 : 1.2} />
                <text x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fill={c} fontWeight="600">{n.n}</text>
              </g>
            ) : (
              <g key={n.n}>
                <line x1={x} x2={x} y1={y} y2={Math.max(10, y - 34 - (n.n - 1) * 16)} stroke={c} />
                <circle cx={x} cy={y} r="3.5" fill="var(--wp-paper)" stroke={c} strokeWidth="1.5" />
                <text x={x > (W - L - R) * 0.6 ? x - 6 : x + 6} textAnchor={x > (W - L - R) * 0.6 ? 'end' : 'start'} y={Math.max(14, y - 36 - (n.n - 1) * 16)} fontSize="14" fontStyle="italic" fill={c} style={{ fontFamily: 'var(--font-serif), serif' }}>{n.label}</text>
              </g>
            );
          })}
          <circle cx={g.xs[last]} cy={g.ys[last]} r="9" fill="none" stroke="var(--wp-spot)" strokeOpacity=".5" />
          <circle cx={g.xs[last]} cy={g.ys[last]} r="4.5" fill="var(--wp-spot)" />
        </g>
        {!phone && months.map((d, i) => (
          <text key={i} x={L + (i / (months.length - 1)) * (W - L - R)} y={H - 4} fontSize="11" fill="var(--wp-muted)" textAnchor={i === 0 ? 'start' : i === months.length - 1 ? 'end' : 'middle'}>
            {d.toLocaleDateString(undefined, { month: 'short' })}
          </text>
        ))}
      </svg>
      {phone && notes.length > 0 && (
        <div className="wp-chips" role="group" aria-label="Chart notes">
          {notes.map((n) => (
            <button key={n.n} type="button" className="wp-chip" aria-pressed={active === n.n} onClick={() => setActive(active === n.n ? null : n.n)}>{n.n} · {n.label}</button>
          ))}
        </div>
      )}
      <figcaption className="wp-cap">
        <span className="wp-serif" style={{ fontSize: 15, color: 'var(--wp-ink)' }}>You are here</span> · {m(now, false)}
        {loanNote && ' · The red band marks the month a loan began.'}
        <span className="sr-only"> {first.toLocaleDateString()} to {end.toLocaleDateString()}</span>
      </figcaption>
    </figure>
  );
}
