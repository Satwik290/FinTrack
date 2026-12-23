'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useWealth } from '@/hooks/usewealth';
import { useWealthHistory } from '@/hooks/useWealthHistory';
import { useDashboardStore } from '@/hooks/useDashboard';
import { monthBars } from '@/lib/wealth/bars';
import { lifeCover } from '@/lib/wealth/cover';
import { toRows, type Filter } from '@/lib/wealth/rows';
import { parseSection, sectionHref, SECTION_ANCHOR } from '@/lib/wealth/section';
import { AddSheet, type AddKind } from '@/components/wealth/glow/AddSheet';
import { OwnRing, Tiles, Yours } from '@/components/wealth/glow/Cards';
import { Holdings } from '@/components/wealth/glow/Holdings';
import { NetWorth, type WorthRange } from '@/components/wealth/glow/NetWorth';
import { ComingUp, CoverPanel, LoansPanel } from '@/components/wealth/glow/Panel';
import { GlowSkeleton, Welcome } from '@/components/wealth/glow/Welcome';

/** "14:00", or "22 Dec, 14:00" when the last check was not today. */
const checked = (iso: string, now: Date) => {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { hour: '2-digit', minute: '2-digit', ...(d.toDateString() !== now.toDateString() && { day: 'numeric', month: 'short' }) });
};

function Wealth() {
  const params = useSearchParams();
  const router = useRouter();
  const start = parseSection(params.get('s'), params.get('f'));
  const [filter, setFilter] = useState<Filter>(start.filter);
  const [range, setRange] = useState<WorthRange>('1Y');
  const [add, setAdd] = useState<{ open: boolean; kind: AddKind | null }>({ open: false, kind: null });
  const [now] = useState(() => new Date());
  const { data, isLoading, refetch, isFetching } = useWealth();
  const history = useWealthHistory(range);
  const { isMasked, togglePrivacyMode } = useDashboardStore();
  const settled = !!data && !history.isLoading; // the chart changes the page height

  const scrolled = useRef(false);
  useEffect(() => {
    if (!settled || scrolled.current) return;
    scrolled.current = true;
    if (start.section !== 'front') document.getElementById(SECTION_ANCHOR[start.section])?.scrollIntoView({ block: 'start' });
    // Only the address the page was opened with scrolls it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled]);

  if (isLoading) return <GlowSkeleton />;
  if (!data) {
    return <div className="wg"><div className="wg-title"><h1>Wealth</h1></div><div className="wg-card wg-quiet"><p>Couldn&rsquo;t load your wealth.</p><button type="button" className="wg-btn is-solid" onClick={() => refetch()}>Try again</button></div></div>;
  }

  const rows = toRows(data);
  const loans = data.liabilities ?? [];
  const empty = !rows.length && !loans.length && !(data.insurancePolicies ?? []).length;
  const bars = monthBars(history.data ?? [], data);
  const stamp = [data.lastSynced?.stocks, data.lastSynced?.mutualFunds].filter((x): x is string => !!x).sort((a, b) => +new Date(a) - +new Date(b)).at(-1);
  const openAdd = (kind: AddKind | null = null) => setAdd({ open: true, kind });

  return (
    <div className="wg" id={SECTION_ANCHOR.front}>
      <div className="wg-title">
        <h1>Wealth</h1>
        {stamp && <span>Prices as of {checked(stamp, now)}</span>}
        <div>
          <button type="button" className="wg-btn" aria-pressed={isMasked} onClick={togglePrivacyMode}>{isMasked ? 'Show amounts' : 'Hide amounts'}</button>
          <button type="button" className="wg-btn" disabled={isFetching} onClick={() => { refetch(); history.refetch(); }}>{isFetching ? 'Refreshing…' : 'Refresh'}</button>
          <button type="button" className="wg-btn is-solid" onClick={() => openAdd()}>Add</button>
        </div>
      </div>
      {empty ? <Welcome onAdd={openAdd} /> : (
        <div className="wg-grid">
          <Tiles s={data} coverGap={lifeCover(data)?.gap ?? 0} />
          <NetWorth bars={bars} netWorth={data.netWorth} range={range} onRange={setRange} status={history.isLoading ? 'loading' : history.isError ? 'error' : 'ready'} />
          <aside className="wg-aside wg-glow" aria-label="Cover, loans and what is due">
            <CoverPanel s={data} onAdd={() => openAdd('policy')} />
            <LoansPanel loans={loans} today={now} />
            <ComingUp s={data} today={now} />
          </aside>
          {rows.length > 0 && <div className="wg-cards"><Yours s={data} bars={bars} /><OwnRing rows={rows} total={data.totalAssets} /></div>}
          <Holdings rows={rows} filter={filter} onFilter={(f) => { setFilter(f); router.replace(sectionHref('markets', f), { scroll: false }); }} total={data.totalAssets} onAdd={() => openAdd()} />
        </div>
      )}
      <AddSheet open={add.open} kind={add.kind} onClose={() => setAdd({ open: false, kind: null })} />
    </div>
  );
}

export default function WealthPage() {
  return <Suspense fallback={<GlowSkeleton />}><Wealth /></Suspense>;
}
