'use client';
import { useMemo } from 'react';
import { useWealth } from './usewealth';
import { useTransactions } from './useTransactions';
import { useGoals } from './useGoals';
import { averageMonthlyExpense } from '@/lib/calculators/prefillData';
import type { Calculator, PrefillData, Values } from '@/lib/calculators/types';

/** Builds PrefillData (major units) from the user's data. A failed query counts as no data. */
export function useCalculatorPrefill(calc: Calculator): { values: Partial<Values>; ready: boolean } {
  const wealth = useWealth();
  const txns = useTransactions();
  const { goals } = useGoals();
  const ready = !wealth.isPending && !txns.isPending;
  const w = wealth.data;
  const t = txns.data;

  const values = useMemo(() => {
    if (!ready || !calc.prefill) return {};
    const sips = (w?.mfHoldings ?? []).filter((h) => h.isSIP && h.sipAmount);
    const data: PrefillData = {
      liabilities: (w?.liabilities ?? []).map((l) => ({
        name: l.loanName,
        balance: l.remainingBalanceInCents / 100,
        ratePct: l.interestRate,
        emi: l.emiInCents ? l.emiInCents / 100 : undefined,
      })),
      netWorth: w?.netWorth,
      totalAssets: w?.totalAssets,
      totalLiabilities: w?.totalLiabilities,
      monthlySpend: t ? averageMonthlyExpense(t, new Date()) : undefined,
      goals: goals.map((g) => ({ title: g.title, target: g.target, current: g.current, deadline: g.deadline })),
      mfSipMonthly: sips.length ? sips.reduce((s, h) => s + (h.sipAmount ?? 0), 0) : undefined,
    };
    return calc.prefill(data);
  }, [ready, calc, w, t, goals]);

  return { values, ready };
}
