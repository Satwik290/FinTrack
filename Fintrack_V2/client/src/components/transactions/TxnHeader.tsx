import type { Range } from '@/lib/dashboard/period';
import { RANGE_LABEL } from '@/lib/transactions/filters';
import { formatMoney } from '@/lib/format';

export function TxnHeader({ range, spend, income, count, masked }: { range: Range; spend: number; income: number; count: number; masked: boolean }) {
  return (
    <div className="ft-tx-head">
      <h1 className="ft-greet">
        Every payment, <em>day by day.</em>
      </h1>
      <p className="ft-tx-sub">
        {RANGE_LABEL[range]}: {formatMoney(spend, { masked })} spent, {formatMoney(income, { masked })} earned, across {count} {count === 1 ? 'payment' : 'payments'}.
      </p>
    </div>
  );
}
