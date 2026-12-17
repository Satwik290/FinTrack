'use client';
import { useWealth } from '@/hooks/usewealth';
import { useDashboardStore } from '@/hooks/useDashboard';
import { formatMoney, formatPct } from '@/lib/format';
import { Card } from './Card';

export function BalanceCard() {
  const masked = useDashboardStore((s) => s.isMasked);
  const { data } = useWealth();
  const assets = data?.totalAssets ?? 0;
  const debt = data?.totalLiabilities ?? 0;
  const max = Math.max(assets, debt) || 1;
  const ratio = assets > 0 ? (debt / assets) * 100 : null;
  const tone = ratio === null ? '' : ratio < 30 ? 'is-good' : ratio < 60 ? 'is-warn' : 'is-bad';

  return (
    <Card title="Balance sheet">
      <div className="ft-balance">
        {[
          { label: 'Assets', value: assets, color: 'var(--accent-teal)' },
          { label: 'Liabilities', value: debt, color: 'var(--accent-ember)' },
        ].map((r) => (
          <div key={r.label} className="ft-balance-row">
            <span>{r.label}</span>
            <b>{formatMoney(r.value, { masked })}</b>
            <span className="ft-bar"><i style={{ width: `${(r.value / max) * 100}%`, background: r.color }} /></span>
          </div>
        ))}
        <p className={`ft-balance-ratio ${tone}`}>
          Debt-to-asset <b>{ratio === null ? '—' : formatPct(ratio)}</b>
          <small>{ratio === null ? 'Add assets to see this' : ratio < 30 ? 'Healthy' : ratio < 60 ? 'Watch it' : 'High'}</small>
        </p>
      </div>
    </Card>
  );
}
