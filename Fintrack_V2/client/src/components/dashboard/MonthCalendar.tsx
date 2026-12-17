'use client';
import { useTransactions } from '@/hooks/useTransactions';
import { useDashboardStore } from '@/hooks/useDashboard';
import { monthCalendar, dotSize, weekendPattern } from '@/lib/dashboard/calendar';
import type { Txn } from '@/lib/dashboard/period';
import { formatMoney } from '@/lib/format';
import { Card } from './Card';

const HEAD = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function MonthCalendar() {
  const masked = useDashboardStore((s) => s.isMasked);
  const { data: txns = [] } = useTransactions() as { data?: Txn[] };
  const today = new Date();
  const cells = monthCalendar(txns, today);
  const max = Math.max(0, ...cells.map((c) => c?.spend ?? 0));
  const pattern = weekendPattern(txns, today);
  const mon = today.toLocaleDateString(undefined, { month: 'short' });

  return (
    <Card title={today.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })} aside="Daily spend">
      <div className="ft-cal" role="list">
        {HEAD.map((h, i) => <span key={i} className={`ft-cal-head${i > 4 ? ' is-weekend' : ''}`} aria-hidden>{h}</span>)}
        {cells.map((c, i) =>
          c === null ? <span key={i} aria-hidden /> : (
            <span
              key={i}
              role="listitem"
              className={`ft-cal-cell${c.weekend ? ' is-weekend' : ''}${c.future ? ' is-future' : ''}${c.today ? ' is-today' : ''}`}
              aria-label={`${mon} ${c.day}: ${formatMoney(c.spend, { masked })}`}
              title={`${mon} ${c.day}: ${formatMoney(c.spend, { masked })}`}
            >
              <i style={{ width: c.future ? 3 : dotSize(c.spend, max), height: c.future ? 3 : dotSize(c.spend, max) }} />
            </span>
          ),
        )}
      </div>
      {pattern && <p className="ft-cal-pattern">{pattern}</p>}
    </Card>
  );
}
