import type { Range } from '@/lib/dashboard/period';
import { formatMoney } from '@/lib/format';
import { RANGE_LABEL } from '@/lib/transactions/filters';
import type { Answer } from '@/lib/transactions/answer';

const monthName = (key: string) => new Intl.DateTimeFormat(undefined, { month: 'short' }).format(new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1));

export function AnswerCard({ data, query, range, masked, compact }: { data: Answer; query: string; range: Range; masked: boolean; compact?: boolean }) {
  const q = query.trim();
  const verb = data.kind === 'earned' ? 'earned' : 'spent';
  const money = (n: number) => formatMoney(n, { masked });

  if (compact) {
    return (
      <div className="ft-tx-answer is-compact" role="status">
        <b>{money(data.total)}</b>
        <span>{data.count} {data.count === 1 ? 'payment' : 'payments'}</span>
        <span>avg {money(data.avg)}</span>
      </div>
    );
  }

  const max = Math.max(...data.months.map((m) => m.total), 0);
  return (
    <section className="ft-tx-answer" aria-label={q ? `Answer for ${q}` : 'Summary'} role="status">
      <p className="ft-tx-answer-label">{q ? <>“{q}” · {RANGE_LABEL[range].toLowerCase()}</> : RANGE_LABEL[range]}</p>
      <p className="ft-tx-answer-total">{money(data.total)}</p>
      <p className="ft-tx-answer-line">
        {q
          ? `${data.count} ${data.count === 1 ? 'payment' : 'payments'}, ${data.count ? `about ${money(data.avg)} each` : verb}`
          : data.topCategory ? `${verb} · mostly ${data.topCategory}` : verb}
      </p>
      <div className="ft-tx-bars" aria-label="Last 6 months">
        {data.months.map((m) => (
          <div key={m.key} className="ft-tx-bar">
            <i style={{ height: `${max > 0 ? Math.max(4, (m.total / max) * 100) : 4}%` }} />
            <span>{monthName(m.key)}</span>
          </div>
        ))}
      </div>
      <p className="ft-tx-answer-foot">Last 6 months{q ? ', matching payments' : ''}</p>
    </section>
  );
}
