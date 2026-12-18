'use client';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useTransactions, type Transaction } from '@/hooks/useTransactions';
import { useDashboardStore } from '@/hooks/useDashboard';
import { useIsPhone } from '@/components/dashboard/useIsPhone';
import { Card } from '@/components/dashboard/Card';
import { inRange } from '@/lib/dashboard/period';
import { groupByDay } from '@/lib/transactions/days';
import { searchTxns } from '@/lib/transactions/search';
import { applyFilters, categoriesByUse, RANGE_LABEL, type Kind } from '@/lib/transactions/filters';
import { answer, heavyDays } from '@/lib/transactions/answer';
import { TxnHeader } from '@/components/transactions/TxnHeader';
import { SearchBar } from '@/components/transactions/SearchBar';
import { FilterChips } from '@/components/transactions/FilterChips';
import { River, RIVER } from '@/components/transactions/River';
import { DayGroup } from '@/components/transactions/DayGroup';
import { AnswerCard } from '@/components/transactions/AnswerCard';
import { AddSheet } from '@/components/transactions/AddSheet';

export default function TransactionsPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <FromUrl />
    </Suspense>
  );
}

/** `?q=` and `?add=1` seed the view; a new value remounts it. */
function FromUrl() {
  const params = useSearchParams();
  const q = params.get('q') ?? '';
  const add = params.get('add') === '1';
  return <TransactionsView key={`${q}|${add}`} initialQuery={q} initialAdd={add} />;
}

function Skeleton() {
  return (
    <div className="ft-tx-wrap" aria-busy="true" aria-label="Loading payments">
      <div className="ft-tx-skel ft-tx-skel-title" />
      <div className="ft-tx-skel ft-tx-skel-bar" />
      <Card className="ft-tx-card">
        {[0, 1, 2].map((i) => (
          <div key={i} className="ft-tx-skel-day">
            <div className="ft-tx-skel ft-tx-skel-head" />
            <div className="ft-tx-skel ft-tx-skel-row" />
            <div className="ft-tx-skel ft-tx-skel-row" />
          </div>
        ))}
      </Card>
    </div>
  );
}

function TransactionsView({ initialQuery, initialAdd }: { initialQuery: string; initialAdd: boolean }) {
  const reduce = useReducedMotion();
  const isPhone = useIsPhone();
  const masked = useDashboardStore((s) => s.isMasked);
  const range = useDashboardStore((s) => s.range);
  const setRange = useDashboardStore((s) => s.setRange);
  const { data, isLoading, isError, refetch } = useTransactions();

  const [now] = useState(() => new Date());
  const [query, setQuery] = useState(initialQuery);
  const [kind, setKind] = useState<Kind>('all');
  const [category, setCategory] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(initialAdd);
  // The phone tab bar's Add button asks this page to open its sheet in place (keeps filters and search).
  useEffect(() => {
    const open = () => setAddOpen(true);
    window.addEventListener('ft:add-payment', open);
    return () => window.removeEventListener('ft:add-payment', open);
  }, []);
  const listRef = useRef<HTMLDivElement>(null);

  const all = useMemo<Transaction[]>(() => data ?? [], [data]);
  const searching = query.trim() !== '';

  const v = useMemo(() => {
    const inR = inRange(all, range, now);
    const filtered = applyFilters(all, { range, kind, category, now });
    const days = groupByDay(filtered);
    const heavy = heavyDays(days);
    const matchIds = new Set(searchTxns(filtered, query).map((t) => t.id));
    const dimmed = new Set(searching ? days.filter((d) => !d.txns.some((t) => matchIds.has(t.id))).map((d) => d.key) : []);
    return {
      spend: inR.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
      income: inR.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
      count: inR.length,
      categories: categoriesByUse(inR),
      days,
      matchIds,
      dimmed,
      riverDays: days.map((d) => ({ key: d.key, spend: d.spend, heavy: heavy.has(d.key) })),
      answer: answer(all, range, query, now),
    };
  }, [all, range, kind, category, query, searching, now]);

  const closeAdd = useCallback(() => {
    setAddOpen(false);
    // Drop ?add=1 so a reload doesn't reopen the sheet (Next syncs native history calls with useSearchParams).
    if (initialAdd) window.history.replaceState(null, '', '/transactions');
  }, [initialAdd]);

  const lift = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.04, duration: 0.4, ease: [0.16, 1, 0.3, 1] as const } });
  const gutter = (isPhone ? RIVER.phone.cx : RIVER.desktop.cx) * 2;

  let body: ReactNode;
  if (isLoading) body = <Skeleton />;
  else if (isError) {
    body = (
      <Card className="ft-tx-note">
        <p>Couldn&apos;t load your payments.</p>
        <button className="ft-tx-btn is-primary" onClick={() => refetch()}>Retry</button>
      </Card>
    );
  } else if (all.length === 0) {
    body = (
      <Card className="ft-tx-note">
        <div className="ft-tx-thin" aria-hidden />
        <p className="ft-tx-note-title">Your first payment starts the river.</p>
        <button className="ft-tx-btn is-primary" onClick={() => setAddOpen(true)}>Add a payment</button>
      </Card>
    );
  } else if (v.days.length === 0 || (searching && v.matchIds.size === 0)) {
    body = (
      <Card className="ft-tx-note">
        <p className="ft-tx-note-title">
          {searching ? <>Nothing matches “{query.trim()}” in the {RANGE_LABEL[range].toLowerCase()}.</> : <>No payments match these filters in the {RANGE_LABEL[range].toLowerCase()}.</>}
        </p>
        {range !== 'ALL' && <button className="ft-tx-btn is-primary" onClick={() => setRange('ALL')}>Search all time</button>}
        {(kind !== 'all' || category) && <button className="ft-tx-btn" onClick={() => { setKind('all'); setCategory(null); }}>Clear filters</button>}
      </Card>
    );
  } else {
    body = (
      <Card className="ft-tx-card">
        <div className="ft-tx-list" ref={listRef} style={{ ['--g' as string]: `${gutter}px` }}>
          <River listRef={listRef} days={v.riverDays} dimmed={v.dimmed} isPhone={isPhone} />
          {v.days.map((d) => (
            <DayGroup
              key={d.key}
              day={d}
              now={now}
              masked={masked}
              query={query}
              matches={searching ? d.txns.filter((t) => v.matchIds.has(t.id)) : d.txns}
              openId={openId}
              onOpen={setOpenId}
            />
          ))}
        </div>
      </Card>
    );
  }

  return (
    <div className="ft-tx-wrap">
      <motion.div {...lift(0)}>
        <TxnHeader range={range} spend={v.spend} income={v.income} count={v.count} masked={masked} />
      </motion.div>
      <motion.div className="ft-tx-sticky" {...lift(1)}>
        <SearchBar value={query} onChange={(q) => { setQuery(q); setOpenId(null); }} />
        {isPhone && searching && <AnswerCard data={v.answer} query={query} range={range} masked={masked} compact />}
      </motion.div>
      <motion.div {...lift(2)}>
        <FilterChips kind={kind} onKind={setKind} category={category} onCategory={setCategory} categories={v.categories} range={range} onRange={setRange} isPhone={isPhone} />
      </motion.div>
      <motion.div className="ft-tx" {...lift(3)}>
        <div className="ft-tx-main-col">{body}</div>
        {!isPhone && (
          <aside className="ft-tx-side">
            <AnswerCard data={v.answer} query={query} range={range} masked={masked} />
            <button className="ft-tx-btn is-primary is-block" onClick={() => setAddOpen(true)}><Plus size={16} aria-hidden /> Add transaction</button>
          </aside>
        )}
      </motion.div>
      {isPhone && (
        <button className="ft-tx-fab" onClick={() => setAddOpen(true)} aria-label="Add transaction"><Plus size={24} aria-hidden /></button>
      )}
      <AddSheet open={addOpen} onClose={closeAdd} />
    </div>
  );
}
