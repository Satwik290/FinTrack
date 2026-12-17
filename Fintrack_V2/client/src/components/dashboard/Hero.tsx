'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useWealth } from '@/hooks/usewealth';
import { useWealthHistory } from '@/hooks/useWealthHistory';
import { useTransactions } from '@/hooks/useTransactions';
import { useBudgets } from '@/hooks/useBudgets';
import { useDashboardStore } from '@/hooks/useDashboard';
import { useAppStore } from '@/store/useAppStore';
import { hashSeed } from '@/lib/dashboard/seed';
import { moodFor, dayPart, skyBlobs, weatherLine } from '@/lib/dashboard/sky';
import { buildRidges, type Pt } from '@/lib/dashboard/ridges';
import { detectEvents } from '@/lib/dashboard/events';
import { budgetUsedPct, monthAggs, type Txn } from '@/lib/dashboard/period';
import { formatMoney } from '@/lib/format';
import { Odometer } from './Odometer';
import { Sky } from './Sky';
import { Ridges, type RidgeMark } from './Ridges';
import { useIsPhone } from './useIsPhone';

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const monthName = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });

export function Hero() {
  const isPhone = useIsPhone();
  const reduce = useReducedMotion() ?? false;
  const masked = useDashboardStore((s) => s.isMasked);
  const range = useDashboardStore((s) => s.range);
  const user = useAppStore((s) => s.user);
  const { data: wealth } = useWealth();
  const { data: history = [] } = useWealthHistory(range);
  const { data: txns = [] } = useTransactions() as { data?: Txn[] };
  const { data: budgets = [] } = useBudgets() as { data?: { limit: number }[] };

  const ref = useRef<HTMLElement>(null);
  const [offscreen, setOffscreen] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOffscreen(!e.isIntersecting));
    if (ref.current) io.observe(ref.current);
    const vis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', vis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, []);

  const netWorth = wealth?.netWorth ?? 0;
  const assets = wealth?.totalAssets ?? 0;
  const liabilities = wealth?.totalLiabilities ?? 0;

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const aggs = useMemo(() => monthAggs(txns), [txns]);
  const thisMonth = aggs.find((a) => a.key === monthKey(now));
  const monthSpend = thisMonth ? Object.values(thisMonth.byCategory).reduce((s, v) => s + v, 0) : 0;
  const used = budgetUsedPct(budgets.map((b) => b.limit), monthSpend);
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
  const first = history[0]?.netWorth;
  const netWorthDeltaPct = first ? ((netWorth - first) / Math.abs(first)) * 100 : null;

  const blobs = skyBlobs(moodFor(used), dayPart(now.getHours()), hashSeed(`${today}:${user?.id ?? 'guest'}`));
  const weather = weatherLine({ budgetUsedPct: used, daysLeft, netWorthDeltaPct });
  const [key, ...rest] = weather.split('. ');

  const { ridges, labels, marks } = useMemo(() => {
    const pts: Pt[] = history.map((h) => ({ t: new Date(h.timestamp).getTime(), v: h.netWorth }));
    const live = wealth ? { t: Date.parse(today), v: wealth.netWorth } : null;
    const r = buildRidges(pts, live, isPhone ? 3 : 6);
    const series = [...pts, ...(live ? [live] : [])];
    const lbl = r.map((_, k) => {
      const cut = series.length - r.length + k;
      return k === r.length - 1 ? 'Now' : series[cut] ? monthName(new Date(series[cut].t)) : '';
    });
    const m: RidgeMark[] = [];
    if (!isPhone && series.length > 1) {
      for (const ev of detectEvents(aggs)) {
        const i = series.findIndex((p) => monthKey(new Date(p.t)) === ev.key);
        const x = i / (series.length - 1);
        if (i >= 0 && m.every((o) => Math.abs(o.x - x) > 0.18)) m.push({ x, label: ev.label });
      }
    }
    return { ridges: r, labels: lbl, marks: m };
  }, [history, wealth, isPhone, aggs, today]);

  const empty = ridges.length === 1;
  const total = assets + liabilities || 1;

  return (
    <section ref={ref} className="ft-hero" aria-label="Net worth">
      <Sky blobs={blobs} animate={!isPhone && !reduce} paused={offscreen || hidden} />
      <div className="ft-hero-top">
        <div className="ft-hero-main">
          <p className="ft-hero-label">Net worth</p>
          <div className="ft-hero-value">
            <Odometer value={netWorth} masked={masked} compact={isPhone && Math.abs(netWorth) >= 1e7} />
          </div>
          <p className="ft-weather">
            <em>{key}{rest.length ? '.' : ''}</em>{rest.length ? ' ' + rest.join('. ') : ''}
          </p>
        </div>
        {!isPhone && (
          <div className="ft-hero-tiles">
            {[
              { label: 'Assets', value: assets, color: 'var(--mint-hi)' },
              { label: 'Liabilities', value: liabilities, color: 'var(--warm-hi)' },
            ].map((t) => (
              <div key={t.label} className="ft-glass">
                <span className="ft-glass-label">{t.label}</span>
                <span className="ft-glass-value">{formatMoney(t.value, { masked, compact: true })}</span>
                <span className="ft-glass-bar"><i style={{ width: `${(t.value / total) * 100}%`, background: t.color }} /></span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="ft-hero-ridges">
        {empty && <span className="ft-ridge-empty">Your horizon builds month by month</span>}
        <Ridges ridges={ridges} labels={labels} marks={marks} height={isPhone ? 56 : 150} animate={!reduce} />
      </div>
    </section>
  );
}
