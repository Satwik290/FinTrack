import type { Transaction } from '@/hooks/useTransactions';
import { formatMoney } from '@/lib/format';
import { dayLabel, type Day } from '@/lib/transactions/days';
import { TxnRow } from './TxnRow';

export function DayGroup({ day, now, masked, query, matches, openId, onOpen }: {
  day: Day<Transaction>;
  now: Date;
  masked: boolean;
  query: string;
  /** Rows of this day that match the typed query (all rows when not searching). */
  matches: Transaction[];
  openId: string | null;
  onOpen: (id: string | null) => void;
}) {
  const { name, sub } = dayLabel(day.key, now);
  const searching = query.trim() !== '';
  const none = searching && matches.length === 0;
  const matchSpend = matches.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  return (
    <section className={`ft-tx-day${none ? ' is-dim' : ''}`} aria-label={`${name} ${sub}`.trim()}>
      <h3 className="ft-tx-dayhead" data-day={day.key}>
        <em>{name}</em>
        {sub && <span className="ft-tx-daysub">{sub}</span>}
        <span className="ft-tx-daytot">
          {none ? (
            <span>no matches</span>
          ) : searching ? (
            <>
              <b>{matches.length} {matches.length === 1 ? 'match' : 'matches'} · {formatMoney(matchSpend, { masked })}</b>
              <span className="ft-tx-of"> of {formatMoney(day.spend, { masked })} that day</span>
            </>
          ) : (
            <>
              {day.spend > 0 && <b>{formatMoney(day.spend, { masked })}</b>}
              {day.income > 0 && <span className="is-income"> {masked ? '' : '+'}{formatMoney(day.income, { masked })}</span>}
            </>
          )}
        </span>
      </h3>
      {!none && (
        <ul className="ft-tx-rows">
          {matches.map((t) => (
            <TxnRow key={t.id} txn={t} masked={masked} open={openId === t.id} onToggle={() => onOpen(openId === t.id ? null : t.id)} />
          ))}
        </ul>
      )}
    </section>
  );
}
