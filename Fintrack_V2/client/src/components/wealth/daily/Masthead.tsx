'use client';
import { Eye, EyeOff, RefreshCw } from 'lucide-react';
import { useDashboardStore } from '@/hooks/useDashboard';
import { formatMoney } from '@/lib/format';
import type { Weather } from '@/lib/wealth/edition';

const hm = (d: Date) => d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

interface Props {
  no: number; date: Date; asOf: string | null; weather: Weather; netWorth: number;
  onRefresh: () => void; refreshing: boolean; compact?: boolean;
}

export function Masthead({ no, date, asOf, weather, netWorth, onRefresh, refreshing, compact }: Props) {
  const { isMasked, togglePrivacyMode } = useDashboardStore();
  const checked = asOf ? new Date(asOf) : null;
  const next = checked ? new Date(checked.getTime() + 4 * 3600_000) : null;
  const eye = (
    <button type="button" className="wp-pill" aria-pressed={isMasked} aria-label={isMasked ? 'Show amounts' : 'Hide amounts'} onClick={togglePrivacyMode}>
      {isMasked ? <EyeOff size={14} /> : <Eye size={14} />}
    </button>
  );
  const refresh = (
    <button type="button" className="wp-pill" aria-busy={refreshing} onClick={onRefresh} aria-label="Refresh prices">
      <RefreshCw size={14} />
    </button>
  );
  const strip = (
    <div className="wp-strip">
      <span>Markets edition · <b>No. {no}</b></span>
      <span>{checked && next ? <>Prices as of <b>{hm(checked)}</b> · next check {hm(next)}</> : 'Prices not checked yet'}</span>
    </div>
  );
  if (compact) {
    return (
      <div>
        {strip}
        <div className="wp-mast" style={{ paddingBottom: 6, borderBottomWidth: 1 }}>
          <h2 style={{ fontSize: 40 }}>The Daily <em>You</em></h2>
        </div>
        <div className="wp-dateline" style={{ borderBottom: 0, padding: '6px 0' }}>
          <div className="r" style={{ justifyContent: 'center' }}>{eye}{refresh}</div>
        </div>
      </div>
    );
  }
  return (
    <header>
      {strip}
      <div className="wp-mast">
        <h2>The Daily <em>You</em></h2>
        <div className="wp-motto">Everything you own, everything you owe, every morning.</div>
      </div>
      <div className="wp-dateline">
        <span className="wp-wx"><i aria-hidden>{weather.icon}</i>Money weather: {weather.word}</span>
        <span className="c">{date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
        <span className="r">One reader · <b className="wp-mono">{formatMoney(netWorth, { masked: isMasked })}</b>{eye}{refresh}</span>
      </div>
    </header>
  );
}
