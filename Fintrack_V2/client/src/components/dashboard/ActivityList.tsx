'use client';
import Link from 'next/link';
import { useTransactions, type Transaction } from '@/hooks/useTransactions';
import { useDashboardStore } from '@/hooks/useDashboard';
import { currencySymbol, formatMoney } from '@/lib/format';
import { localDate } from '@/lib/dashboard/period';
import { Card } from './Card';

const AVATAR = ['#DCE5FF', '#D3F3EC', '#FFE6D6', '#F3E3F7', '#FFF0C2'];

function when(date: string): string {
  const d = localDate(date);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - d.getTime()) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function ActivityList() {
  const masked = useDashboardStore((s) => s.isMasked);
  const { data = [] } = useTransactions() as { data?: Transaction[] };
  const latest = [...data].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  return (
    <Card title="Activity" aside={<Link href="/transactions" className="ft-link">View all →</Link>}>
      {latest.length === 0 ? (
        <p className="ft-empty">No transactions yet.</p>
      ) : (
        <ul className="ft-activity">
          {latest.map((t) => {
            const income = t.type === 'income';
            const label = t.merchant || t.category;
            return (
              <li key={t.id}>
                <span className="ft-avatar-sm" style={{ background: income ? '#E3F7EA' : AVATAR[label.charCodeAt(0) % AVATAR.length] }} aria-hidden>
                  {income ? currencySymbol() : label.charAt(0).toUpperCase()}
                </span>
                <span className="ft-activity-main">
                  <b>{label}</b>
                  <small>{t.category} · {when(t.date)}</small>
                </span>
                <span className={`ft-activity-amt${income ? ' is-income' : ''}`}>
                  {income && !masked ? '+' : ''}{formatMoney(t.amount, { masked })}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
