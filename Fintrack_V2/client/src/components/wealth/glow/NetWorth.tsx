'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useDashboardStore } from '@/hooks/useDashboard';
import { barScale, tickLabels, type MonthBar } from '@/lib/wealth/bars';
import { useMoney } from './useMoney';

export type WorthRange = '1Y' | 'ALL';
const RANGES: [WorthRange, string][] = [['1Y', '1Y'], ['ALL', 'All']];

interface Props { bars: MonthBar[]; netWorth: number; range: WorthRange; onRange: (r: WorthRange) => void; status: 'ready' | 'loading' | 'error' }

/** Net worth, one bar per month from where it opened to where it closed. On phones CSS turns it into the coloured card. */
export function NetWorth({ bars, netWorth, range, onRange, status }: Props) {
  const m = useMoney();
  const masked = useDashboardStore((s) => s.isMasked);
  const [picked, setPicked] = useState<string | null>(null);
  const view = useRef<HTMLDivElement>(null);
  const cur = bars.find((b) => b.key === picked) ?? bars.at(-1);
  // A long history scrolls sideways; start at the newest month.
  useEffect(() => { if (view.current) view.current.scrollLeft = view.current.scrollWidth; }, [bars.length]);

  const { lo, hi, ticks } = bars.length ? barScale(bars) : { lo: 0, hi: 1, ticks: [] };
  const ticksText = tickLabels(ticks, masked);
  const at = (v: number) => `${((hi - v) / (hi - lo)) * 100}%`;
  const one = (d: Date, long: boolean) => d.toLocaleDateString(undefined, { month: long ? 'long' : 'short', ...((long || d.getMonth() === 0) && bars.length > 12 && { year: long ? 'numeric' : '2-digit' }) });
  const name = (b: MonthBar, long = false) => one(b.month, long) + (b.until ? `${long ? ' to ' : '–'}${one(b.until, long)}` : '');
  const change = (b: MonthBar) => (b.to === b.from ? `No change in ${name(b, true)}` : `${b.to > b.from ? 'Up' : 'Down'} ${m(Math.abs(b.to - b.from))} in ${name(b, true)}`);

  return (
    <section className="wg-card wg-worth" aria-labelledby="wg-worth-h">
      <div className="wg-head">
        <h2 id="wg-worth-h">Net worth</h2>
        {(bars.length > 0 || status !== 'ready') && (
          <div className="wg-seg" role="group" aria-label="Months shown">
            {RANGES.map(([r, l]) => <button key={r} type="button" aria-pressed={range === r} onClick={() => { setPicked(null); onRange(r); }}>{l}</button>)}
          </div>
        )}
      </div>
      <div className="wg-now" aria-live="polite">
        <strong>{m(cur?.to ?? netWorth)}</strong>
        {cur && <span>{change(cur)}</span>}
      </div>
      {cur ? (
        <div className="wg-plot">
          <div className="wg-bars-view" ref={view}>
            <div className="wg-bars" style={{ minWidth: bars.length * 26 }}>
              {ticks.map((t) => <i key={t} className="wg-gridline" style={{ top: at(t) }} aria-hidden />)}
              {bars.map((b, i) => (
                <button key={b.key} type="button" aria-pressed={b === cur} aria-label={`${name(b, true)}: ${m(b.to)}. ${change(b)}`} onClick={() => setPicked(b.key)}
                  className={b.to < b.from ? 'is-down' : undefined}
                  style={{ '--top': at(Math.max(b.from, b.to)), '--h': `${(Math.abs(b.to - b.from) / (hi - lo)) * 100}%`, '--end': at(b.to), '--i': i } as CSSProperties}>
                  <span className="wg-bar" /><span className="wg-mon">{name(b)}</span>
                </button>
              ))}
              <i className="wg-line" style={{ top: at(cur.to) }} aria-hidden />
            </div>
          </div>
          <div className="wg-ticks" aria-hidden>{ticks.map((t, i) => <span key={t} style={{ top: at(t) }}>{ticksText[i]}</span>)}</div>
        </div>
      ) : (
        <p className="wg-quiet">{status === 'loading' ? 'Loading past months…' : status === 'error' ? 'Past months could not be loaded. Refresh to try again.' : 'Your chart starts on the 1st of next month and gains one bar a month.'}</p>
      )}
    </section>
  );
}
