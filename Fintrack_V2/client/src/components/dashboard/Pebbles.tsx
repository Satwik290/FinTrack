'use client';
import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTransactions } from '@/hooks/useTransactions';
import { useDashboardStore } from '@/hooks/useDashboard';
import { inRange, type Txn } from '@/lib/dashboard/period';
import { spendShares, packPebbles } from '@/lib/dashboard/pebbles';
import { formatMoney, formatPct } from '@/lib/format';
import { Card } from './Card';

const W = 260;
const H = 150;
const TINTS: [RegExp, string, string][] = [
  [/food|grocer|dining|restaurant/i, '#DCE5FF', '#1E4FB8'],
  [/transport|travel|fuel|cab|commute/i, '#D3F3EC', '#0B6B5C'],
  [/shop/i, '#FFE6D6', '#9E4418'],
  [/bill|utilit|rent/i, '#F3E3F7', '#7B3A8C'],
  [/entertain|movie|fun|subscri/i, '#FFF0C2', '#7a6420'],
];
const OTHER: [string, string] = ['#ECE8E1', '#55534F'];

/** Named matches first; unmatched categories take the unused tints in order, then the grey. */
function tintsFor(categories: string[]): Record<string, [string, string]> {
  const out: Record<string, [string, string]> = {};
  const used = new Set<number>();
  for (const c of categories) {
    const i = TINTS.findIndex(([re], j) => !used.has(j) && re.test(c));
    if (i >= 0) { used.add(i); out[c] = [TINTS[i][1], TINTS[i][2]]; }
  }
  for (const c of categories) {
    if (out[c]) continue;
    const i = c === 'Other' ? -1 : TINTS.findIndex((_, j) => !used.has(j));
    if (i >= 0) { used.add(i); out[c] = [TINTS[i][1], TINTS[i][2]]; } else out[c] = OTHER;
  }
  return out;
}

export function Pebbles() {
  const reduce = useReducedMotion();
  const masked = useDashboardStore((s) => s.isMasked);
  const range = useDashboardStore((s) => s.range);
  const { data: txns = [] } = useTransactions() as { data?: Txn[] };
  const [active, setActive] = useState<string | null>(null);

  const { pebbles, tints, shares } = useMemo(() => {
    const s = spendShares(inRange(txns, range, new Date()));
    return { shares: s, pebbles: packPebbles(s, W, H), tints: tintsFor(s.map((x) => x.category)) };
  }, [txns, range]);

  return (
    <Card title="Where it went" aside={range === 'ALL' ? 'All time' : `Last ${range}`}>
      <svg viewBox={`0 0 ${W} ${H}`} className="ft-pebbles" aria-hidden>
        {pebbles.length === 0 ? (
          <g>
            <circle cx={W / 2} cy={H / 2} r={44} fill="var(--track)" />
            <text x={W / 2} y={H / 2 + 3} textAnchor="middle" className="ft-pebble-name" fill="var(--text-muted)">No spending yet</text>
          </g>
        ) : (
          pebbles.map((p, i) => {
            const [bg, fg] = tints[p.category];
            const on = active === p.category;
            // Fit the label inside the circle: ~0.58em per character across ~85% of the diameter.
            const fit = Math.min(10, p.r / 2.6, (1.7 * p.r) / (p.category.length * 0.58));
            return (
              <g key={p.category} transform={`translate(${p.x} ${p.y})`}>
              <motion.g
                style={{ cursor: 'grab' }}
                initial={reduce ? false : { scale: 0, opacity: 0 }}
                animate={{ scale: on ? 1.06 : 1, opacity: 1 }}
                whileHover={{ scale: 1.06 }}
                transition={{ type: 'spring', bounce: 0.45, duration: 0.7, delay: reduce ? 0 : i * 0.12 }}
                drag
                dragSnapToOrigin
                dragElastic={0.4}
                onTap={() => setActive(on ? null : p.category)}
                onHoverStart={() => setActive(p.category)}
                onHoverEnd={() => setActive(null)}
              >
                <circle r={p.r} fill={bg} />
                {fit >= 6 && (
                  <text textAnchor="middle" y={on ? -2 : 3} fill={fg} className="ft-pebble-name" style={{ fontSize: fit }}>
                    {p.category}
                  </text>
                )}
                {on && (
                  <text textAnchor="middle" y={fit >= 6 ? 9 : 3} fill={fg} className="ft-pebble-amt" style={{ fontSize: Math.min(9, Math.max(7, p.r / 3)) }}>
                    {formatMoney(p.amount, { masked, compact: true })}
                  </text>
                )}
              </motion.g>
              </g>
            );
          })
        )}
      </svg>
      <ul className="sr-only">
        {shares.length === 0 ? <li>No spending yet</li> : shares.map((s) => <li key={s.category}>{s.category}: {formatPct(s.share * 100)} of spending</li>)}
      </ul>
    </Card>
  );
}
