'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useWealth } from '@/hooks/usewealth';
import { useWealthHistory } from '@/hooks/useWealthHistory';
import { useDashboardStore } from '@/hooks/useDashboard';
import { useAppStore } from '@/store/useAppStore';
import { useIsPhone } from '@/components/dashboard/useIsPhone';
import { formatMoney } from '@/lib/format';
import { toRows, type Filter } from '@/lib/wealth/rows';
import { buildEdition } from '@/lib/wealth/edition';
import { chartNotes } from '@/lib/wealth/notes';
import { parseSection, sectionHref, SECTION_ANCHOR, type Section } from '@/lib/wealth/section';
import { Masthead } from '@/components/wealth/daily/Masthead';
import { Tape } from '@/components/wealth/daily/Tape';
import { WealthSkeleton } from '@/components/wealth/daily/WealthSkeleton';
import { LeadStory } from '@/components/wealth/daily/LeadStory';
import { NetWorthChart } from '@/components/wealth/daily/NetWorthChart';
import { Breakdown, Rail } from '@/components/wealth/daily/Rail';
import { Listings } from '@/components/wealth/daily/Listings';
import { DebtDesk } from '@/components/wealth/daily/DebtDesk';
import { CoverDesk } from '@/components/wealth/daily/CoverDesk';
import { Classifieds } from '@/components/wealth/daily/Classifieds';
import { AddSheet, type AddKind } from '@/components/wealth/daily/AddSheet';
import { PhoneSections } from '@/components/wealth/daily/PhoneSections';

const hm = (d: Date) => d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

function Paper() {
  const params = useSearchParams();
  const router = useRouter();
  const phone = useIsPhone();
  const { data, isLoading, isError, refetch, isFetching } = useWealth();
  const { data: history = [] } = useWealthHistory('1Y');
  const { isMasked } = useDashboardStore();
  const userId = useAppStore((s) => s.user?.id);
  const initial = parseSection(params.get('s'), params.get('f'));
  const [section, setSection] = useState<Section>(initial.section);
  const [filter, setFilter] = useState<Filter>(initial.filter);
  const [add, setAdd] = useState<{ open: boolean; kind: AddKind | null }>({ open: false, kind: null });
  const [now] = useState(() => new Date());
  const loaded = !!data;

  useEffect(() => {
    if (phone || !loaded || initial.section === 'front') return;
    const id = initial.section === 'markets' ? (initial.filter === 'funds' ? 'wp-funds' : 'wp-stocks') : SECTION_ANCHOR[initial.section];
    document.getElementById(id)?.scrollIntoView({ block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, loaded]);

  const go = (s: Section, f: Filter = filter) => { setSection(s); router.replace(sectionHref(s, f), { scroll: false }); };
  const openAdd = (kind: AddKind | null = null) => setAdd({ open: true, kind });

  if (isLoading) return <WealthSkeleton />;
  if (isError || !data) {
    return (
      <div className="ft-paper"><div className="wp-empty">Couldn&rsquo;t load your paper<br />
        <button type="button" className="wp-pill" onClick={() => refetch()}>Try again</button></div></div>
    );
  }

  const m = (n: number) => formatMoney(n, { masked: isMasked });
  const rows = toRows(data);
  const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const edition = buildEdition(data, { seedKey: `${userId ?? 'guest'}:${localDate}`, date: now, money: m });
  const from = new Date(now); from.setMonth(from.getMonth() - 12);
  const notes = chartNotes(data, from, now);
  const stamps = [data.lastSynced?.stocks, data.lastSynced?.mutualFunds].filter(Boolean) as string[];
  const asOf = stamps.length ? stamps.sort().at(-1)! : null;
  const chart = (v: 'desktop' | 'phone') => <NetWorthChart history={history} now={data.netWorth} notes={notes} variant={v} />;
  const head = { no: edition.no, date: now, asOf, weather: edition.story.weather, netWorth: data.netWorth, onRefresh: () => { refetch(); }, refreshing: isFetching };
  const filed = hm(now);

  if (phone) {
    return (
      <div className="ft-paper" id={SECTION_ANCHOR.front}>
        <PhoneSections section={section} onSection={go} header={<Masthead {...head} compact />}>
          {{
            front: (<>
              <Tape rows={rows} loans={data.liabilities} />
              <LeadStory story={edition.story} chart={chart('phone')} filedAt={filed} collapsible />
              <div style={{ marginTop: 18 }}><Rail s={data} rows={rows} variant="phone" /></div>
              <Classifieds ads={edition.ads} max={2} />
            </>),
            markets: (<><Breakdown allocation={data.allocation ?? []} />
              <Listings rows={rows} filter={filter} onFilter={(f) => { setFilter(f); router.replace(sectionHref('markets', f), { scroll: false }); }} variant="phone" totalAssets={data.totalAssets} onAdd={() => openAdd()} /></>),
            debt: <DebtDesk liabilities={data.liabilities ?? []} />,
            cover: <CoverDesk s={data} onAdd={() => openAdd('policy')} />,
          }}
        </PhoneSections>
        <button type="button" className="wp-add" onClick={() => openAdd()}>+ Add</button>
        <AddSheet open={add.open} kind={add.kind} onClose={() => setAdd({ open: false, kind: null })} />
      </div>
    );
  }

  return (
    <div className="ft-paper" id={SECTION_ANCHOR.front}>
      <Masthead {...head} />
      <Tape rows={rows} loans={data.liabilities} />
      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 12 }}>
        <button type="button" className="wp-pill" onClick={() => openAdd()}>+ Add</button>
      </div>
      <div className="wp-front" style={{ paddingTop: 10 }}>
        <div className="wp-lead"><LeadStory story={edition.story} chart={chart('desktop')} filedAt={filed} /></div>
        <Rail s={data} rows={rows} variant="desktop" />
      </div>
      <div className="wp-fold" id={SECTION_ANCHOR.markets}>
        <Listings rows={rows} filter="all" onFilter={() => {}} variant="desktop" totalAssets={data.totalAssets} onAdd={() => openAdd()} />
        <DebtDesk liabilities={data.liabilities ?? []} />
        <CoverDesk s={data} onAdd={() => openAdd('policy')} />
      </div>
      <Classifieds ads={edition.ads} max={3} />
      <AddSheet open={add.open} kind={add.kind} onClose={() => setAdd({ open: false, kind: null })} />
    </div>
  );
}

export default function WealthPage() {
  return <Suspense fallback={<WealthSkeleton />}><Paper /></Suspense>;
}
