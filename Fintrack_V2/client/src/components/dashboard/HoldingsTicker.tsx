'use client';
import { useReducedMotion } from 'framer-motion';
import { useWealth, type TopHolding } from '@/hooks/usewealth';
import { formatPct } from '@/lib/format';
import { useIsPhone } from './useIsPhone';

function Items({ items, hidden }: { items: TopHolding[]; hidden?: boolean }) {
  return (
    <ul className="ft-ticker-list" aria-hidden={hidden || undefined}>
      {items.map((h) => (
        <li key={h.id} className="ft-ticker-item">
          <span>{h.name}</span>
          <b style={{ color: h.pnlPct >= 0 ? '#5BE39A' : '#FF7A70' }}>{formatPct(h.pnlPct, true)}</b>
        </li>
      ))}
    </ul>
  );
}

/** Holdings marquee: total return per holding. Static scroll row on phone or with reduced motion. */
export function HoldingsTicker() {
  const { data } = useWealth();
  const reduce = useReducedMotion();
  const isPhone = useIsPhone();
  const seen = new Set<string>();
  const items = [...(data?.top5Performers ?? []), ...(data?.top5Losers ?? [])].filter((h) => !seen.has(h.id) && seen.add(h.id));
  if (!items.length) return null;
  const still = reduce || isPhone;

  return (
    <section className={`ft-ticker${still ? ' is-still' : ''}`} aria-label="Total return" tabIndex={still ? undefined : 0}>
      <span className="ft-ticker-tag">Total return</span>
      <div className="ft-ticker-window">
        <div className="ft-ticker-track">
          <Items items={items} />
          {!still && <Items items={items} hidden />}
        </div>
      </div>
    </section>
  );
}
