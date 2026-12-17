'use client';
import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useWealth } from '@/hooks/usewealth';
import { useTransactions } from '@/hooks/useTransactions';
import { useBudgets } from '@/hooks/useBudgets';
import { useDashboardStore } from '@/hooks/useDashboard';
import { periodTotals, budgetUsedPct, monthAggs, type Txn } from '@/lib/dashboard/period';
import { Card } from './Card';

const clamp = (v: number) => Math.min(100, Math.max(0, v));
const R = [52, 40, 28];
const EASE = [0.16, 1, 0.3, 1] as const;

function Burst({ r }: { r: number }) {
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <motion.circle
            key={i}
            r={2.5}
            fill="currentColor"
            initial={{ cx: 60 + Math.cos(a) * r, cy: 60 + Math.sin(a) * r, opacity: 1 }}
            animate={{ cx: 60 + Math.cos(a) * (r + 12), cy: 60 + Math.sin(a) * (r + 12), opacity: 0 }}
            transition={{ duration: 0.8, delay: 1.9, ease: 'easeOut' }}
          />
        );
      })}
    </>
  );
}

export function RingsCard() {
  const reduce = useReducedMotion();
  const range = useDashboardStore((s) => s.range);
  const { data: wealth } = useWealth();
  const { data: txns = [] } = useTransactions() as { data?: Txn[] };
  const { data: budgets = [] } = useBudgets() as { data?: { limit: number }[] };

  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const month = monthAggs(txns).find((a) => a.key === ym);
  const used = budgetUsedPct(budgets.map((b) => b.limit), month ? Object.values(month.byCategory).reduce((s, v) => s + v, 0) : 0);

  const rings = [
    { id: 'savings', label: 'Savings rate', value: clamp(periodTotals(txns, range, now).savingsRate), color: 'var(--success)' },
    // The API reports 100% (nothing owed) for an account with no data at all; show a dash until there is something to measure.
    { id: 'freedom', label: 'Financial freedom', value: wealth && (wealth.totalAssets > 0 || wealth.totalLiabilities > 0) ? clamp(wealth.financialFreedomPct ?? 0) : null, color: 'var(--accent-blue)' },
    { id: 'budget', label: 'Budget left', value: used === null ? null : clamp(100 - used), color: 'var(--accent-ember)' },
  ];

  // One burst per ring per month per session.
  const [bursts, setBursts] = useState<string[]>([]);
  const full = rings.filter((r) => r.value === 100).map((r) => r.id).join();
  useEffect(() => {
    if (!full) return;
    const fire = full.split(',').filter((id) => {
      const key = `ft-ring-burst-${id}-${ym}`;
      if (sessionStorage.getItem(key)) return false;
      sessionStorage.setItem(key, '1');
      return true;
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (fire.length) setBursts(fire);
  }, [full, ym]);

  return (
    <Card title="Your rings">
      <div className="ft-rings">
        <svg viewBox="0 0 120 120" width={132} height={132} role="img" aria-label={rings.map((r) => `${r.label} ${r.value === null ? 'no budget' : Math.round(r.value) + '%'}`).join(', ')}>
          {rings.map((r, i) => (
            <g key={r.id} transform="rotate(-90 60 60)" style={{ color: r.color }}>
              <circle cx={60} cy={60} r={R[i]} fill="none" stroke="var(--track)" strokeWidth={9} />
              {!!r.value && (
                <motion.circle
                  cx={60} cy={60} r={R[i]} fill="none" stroke="currentColor" strokeWidth={9} strokeLinecap="round"
                  initial={{ pathLength: reduce ? r.value / 100 : 0 }}
                  animate={{ pathLength: r.value / 100 }}
                  transition={{ duration: reduce ? 0 : 1.8, delay: i * 0.15, ease: EASE }}
                />
              )}
              {bursts.includes(r.id) && !reduce && <Burst r={R[i]} />}
            </g>
          ))}
        </svg>
        <ul className="ft-rings-legend">
          {rings.map((r) => (
            <li key={r.id}>
              <i style={{ background: r.color }} />
              <span>{r.label}</span>
              <b>{r.value === null ? '—' : `${Math.round(r.value)}%`}</b>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
