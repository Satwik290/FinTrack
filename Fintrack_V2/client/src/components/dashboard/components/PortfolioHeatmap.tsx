'use client';
import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useWealth } from '@/hooks/usewealth';
import { useDashboardStore } from '@/hooks/useDashboard';
import { formatMoney, formatPct } from '@/lib/format';
import { Card } from '../Card';
import { useIsPhone } from '../useIsPhone';

type Kind = 'MF' | 'STOCK' | 'ASSET';
const tone = (pct: number, kind: Kind) => (kind === 'ASSET' ? 'is-asset' : pct > 5 ? 'is-up2' : pct >= 0 ? 'is-up' : pct > -8 ? 'is-down' : 'is-down2');

export function PortfolioHeatmap() {
  const { data: wealth } = useWealth();
  const masked = useDashboardStore((s) => s.isMasked);
  const isPhone = useIsPhone();

  const items = useMemo(() => {
    const mf = (wealth?.mfHoldings ?? []).map((h) => ({ name: h.schemeName, val: h.currentValue, pct: h.pnlPct, kind: 'MF' as Kind }));
    const stk = (wealth?.stockHoldings ?? []).map((h) => ({ name: h.companyName, val: h.currentValue, pct: h.pnlPct, kind: 'STOCK' as Kind }));
    const ast = (wealth?.assets ?? []).map((a) => ({ name: a.name, val: a.currentValueInCents / 100, pct: 0, kind: 'ASSET' as Kind }));
    return [...mf, ...stk, ...ast].sort((a, b) => b.val - a.val).slice(0, 8);
  }, [wealth]);
  const total = items.reduce((s, h) => s + h.val, 0) || 1;
  const reduce = useReducedMotion();

  return (
    <Card title="Portfolio" aside="Size is value, colour is return">
      {!items.length ? (
        <p className="ft-empty">Add investments to see your portfolio.</p>
      ) : isPhone ? (
        <ol className="ft-rank">
          {items.map((h, i) => (
            <li key={h.name + i}>
              <span className={`ft-rank-dot ${tone(h.pct, h.kind)}`} aria-hidden />
              <span className="ft-rank-name">{h.name}</span>
              <b>{formatMoney(h.val, { masked, compact: true })}</b>
              <small className={h.kind === 'ASSET' ? '' : h.pct >= 0 ? 'is-pos' : 'is-neg'}>{h.kind === 'ASSET' ? 'Asset' : formatPct(h.pct, true)}</small>
            </li>
          ))}
        </ol>
      ) : (
        <div className="ft-heat">
          {items.map((h, i) => {
            const w = (h.val / total) * 100;
            return (
              <motion.div
                key={h.name + i}
                className={`ft-heat-cell ${tone(h.pct, h.kind)}`}
                initial={reduce ? false : { opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
                style={{ flexBasis: w > 18 ? '43%' : w > 8 ? '28%' : w > 4 ? '20%' : '16%', minHeight: w > 18 ? 92 : w > 8 ? 72 : 58 }}
              >
                <p>{h.name}</p>
                <div>
                  <b>{formatMoney(h.val, { masked, compact: true })}</b>
                  {h.kind !== 'ASSET' && <small>{formatPct(h.pct, true)}</small>}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
