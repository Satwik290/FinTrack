'use client';
import { useDashboardStore } from '@/hooks/useDashboard';
import { formatMoney } from '@/lib/format';

/** Money in the user's currency, hidden when the app-wide "hide amounts" switch is on. */
export function useMoney() {
  const masked = useDashboardStore((s) => s.isMasked);
  return (n: number, compact = false) => formatMoney(n, { masked, compact });
}

export const dayMonth = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
export const monthYear = (d: Date) => d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
