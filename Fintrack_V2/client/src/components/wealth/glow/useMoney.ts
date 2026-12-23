'use client';
import { useDashboardStore } from '@/hooks/useDashboard';
import { formatMoney } from '@/lib/format';

/** Money in the user's currency, hidden when the app-wide "hide amounts" switch is on. */
export function useMoney() {
  const masked = useDashboardStore((s) => s.isMasked);
  return (n: number, compact = false) => formatMoney(n, { masked, compact });
}

/** The year shows only when the date is too far off to be obvious. */
export const dayMonth = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(Math.abs(+d - Date.now()) > 300 * 864e5 && { year: 'numeric' }) });
export const monthYear = (d: Date) => d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
