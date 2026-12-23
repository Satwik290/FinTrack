'use client';
import type { WealthSummary } from '@/hooks/usewealth';
import { formatPct } from '@/lib/format';
import type { MonthBar } from '@/lib/wealth/bars';
import { groupRows } from '@/lib/wealth/groups';
import type { Row } from '@/lib/wealth/rows';
import { useMoney } from './useMoney';

function Tile({ label, value, only }: { label: string; value: string; only?: 'phone' | 'wide' }) {
  return <div className={`wg-card wg-tile${only ? ` is-${only}` : ''}`}><dt>{label}</dt><dd className={value.length > 12 ? 'is-long' : undefined}>{value}</dd></div>;
}

export function Tiles({ s, coverGap }: { s: WealthSummary; coverGap: number }) {
  const m = useMoney();
  const invests = s.totalInvested > 0;
  const gain = invests ? `${s.totalPnl >= 0 ? '+' : '−'}${m(Math.abs(s.totalPnl))}` : 'None yet';
  const pct = invests ? `${s.totalPnlPct < 0 ? '−' : '+'}${formatPct(Math.abs(s.totalPnlPct))}` : 'None yet';
  return (
    <dl className="wg-tiles">
      <Tile label="You own" value={m(s.totalAssets)} />
      <Tile label="You owe" value={m(s.totalLiabilities)} />
      <Tile label="Invested" value={m(s.totalInvested)} only="wide" />
      <Tile label={s.totalPnl < 0 ? 'Loss since bought' : 'Gain since bought'} value={gain} />
      <Tile label="Return since bought" value={pct} only={coverGap > 0 ? 'wide' : undefined} />
      {coverGap > 0 && <Tile label="Life cover short" value={m(coverGap)} only="phone" />}
    </dl>
  );
}

export function Yours({ s, bars }: { s: WealthSummary; bars: MonthBar[] }) {
  if (s.totalAssets <= 0) return null;
  const now = Math.min(1, Math.max(0, s.netWorth / s.totalAssets));
  const months = bars.slice(-12);
  const month = (b: MonthBar) => b.month.toLocaleDateString(undefined, { month: 'short' });
  const line = s.totalLiabilities <= 0 ? 'You own all of it' : s.netWorth < 0 ? 'You owe more than you own' : 'The rest is owed on loans';
  return (
    <section className="wg-card wg-yours">
      <h2>How much is yours</h2>
      <div className="wg-mid">{formatPct(now * 100).replace(/[.,]0%$/, '%')}</div>
      <p>{line}</p>
      {months.length > 1 ? (
        <>
          <div className="wg-shares" role="img" aria-label={`From ${formatPct((months[0].share ?? 0) * 100)} in ${month(months[0])} to ${formatPct(now * 100)} now`}>
            {months.map((b) => <span key={b.key}><i style={{ flexGrow: 1 - (b.share ?? 0) }} /><b style={{ flexGrow: b.share ?? 0 }} /></span>)}
          </div>
          <div className="wg-ends" aria-hidden><span>{month(months[0])}</span><span>{month(months.at(-1)!)}</span></div>
        </>
      ) : (
        <div className="wg-meter" aria-hidden><b style={{ width: `${now * 100}%` }} /></div>
      )}
    </section>
  );
}

const R = 62, C = 2 * Math.PI * R;

export function OwnRing({ rows, total }: { rows: Row[]; total: number }) {
  const m = useMoney();
  const groups = groupRows(rows);
  if (!groups.length) return null;
  const gap = groups.length > 1 ? 1.5 : 0;
  const start = (i: number) => groups.slice(0, i).reduce((s, g) => s + g.pct, 0);
  return (
    <section className="wg-card wg-own">
      <h2>What you own</h2>
      <div className="wg-ringrow">
        <div className="wg-ring">
          <svg viewBox="0 0 160 160" aria-hidden><g transform="rotate(-90 80 80)" fill="none" strokeWidth="25">
            {groups.map((g, i) => <circle key={g.group} cx="80" cy="80" r={R} className={`wg-g-${g.group}`} strokeDasharray={`${Math.max(0.5, (g.pct / 100) * C - gap)} ${C}`} strokeDashoffset={(-start(i) / 100) * C} />)}
          </g></svg>
          <div><strong>{m(total, total >= 1e8)}</strong><span>You own</span></div>
        </div>
        <ul>
          {groups.map((g) => <li key={g.group}><i className={`wg-dot wg-g-${g.group}`} aria-hidden /><span>{g.label}</span><span>{formatPct(g.pct)}</span></li>)}
        </ul>
      </div>
    </section>
  );
}
