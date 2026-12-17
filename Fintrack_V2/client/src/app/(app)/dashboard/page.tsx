'use client';
import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useWealth } from '@/hooks/usewealth';
import { useTransactions } from '@/hooks/useTransactions';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton';
import { Hero } from '@/components/dashboard/Hero';
import { HoldingsTicker } from '@/components/dashboard/HoldingsTicker';
import { RingsCard } from '@/components/dashboard/RingsCard';
import { MonthCalendar } from '@/components/dashboard/MonthCalendar';
import { NoteDeck } from '@/components/dashboard/NoteDeck';
import { Pebbles } from '@/components/dashboard/Pebbles';
import { ActivityList } from '@/components/dashboard/ActivityList';
import { BalanceCard } from '@/components/dashboard/BalanceCard';
import { PortfolioHeatmap } from '@/components/dashboard/components/PortfolioHeatmap';

/** One staggered entrance step; `po` is the phone order from spec §7.5. */
function In({ i, po, children }: { i: number; po: number; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="ft-in"
      style={{ ['--po' as string]: po }}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default function DashboardPage() {
  const { isLoading: wealthLoading } = useWealth();
  const { isLoading: txnLoading } = useTransactions();
  if (wealthLoading || txnLoading) return <DashboardSkeleton />;

  return (
    <div className="ft-dash">
      <In i={0} po={1}><DashboardHeader /></In>
      <In i={1} po={2}><Hero /></In>
      <In i={2} po={8}><HoldingsTicker /></In>
      <div className="ft-row ft-row-3">
        <In i={3} po={4}><RingsCard /></In>
        <In i={4} po={5}><MonthCalendar /></In>
        <In i={5} po={3}><NoteDeck /></In>
      </div>
      <div className="ft-row ft-row-2">
        <In i={6} po={7}><ActivityList /></In>
        <In i={7} po={6}><Pebbles /></In>
      </div>
      <div className="ft-row ft-row-bal">
        <In i={8} po={9}><BalanceCard /></In>
        <In i={9} po={10}><PortfolioHeatmap /></In>
      </div>
    </div>
  );
}
