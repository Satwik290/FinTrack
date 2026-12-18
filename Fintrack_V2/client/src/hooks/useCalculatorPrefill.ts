'use client';
import { useMemo } from 'react';
import { useWealth } from './usewealth';
import { useTransactions } from './useTransactions';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { averageMonthlyExpense, round2, toPrefillGoals } from '@/lib/calculators/prefillData';
import type { Calculator, PrefillData, Values } from '@/lib/calculators/types';

interface ServerGoal { title: string; target: number; current: number; deadline: string | null }
export interface NewGoal { title: string; target: number; deadline: string }

/** Same key and fetch as the Goals page, so both share one cache entry. */
const useGoalsQuery = (enabled: boolean) =>
  useQuery<ServerGoal[]>({
    queryKey: ['goals'],
    enabled,
    queryFn: async () => {
      const res = await api.get('/goals');
      return Array.isArray(res.data) ? res.data : (res.data.data ?? []);
    },
  });

/** Creates a goal through the real API; `deadline` must already be a full ISO datetime. Amounts are major units. */
function useCreateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: NewGoal & { icon: string }) => (await api.post('/goals', dto)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['goals'] }),
  });
}

/** Builds PrefillData (major units) from the user's data. A failed query counts as no data. */
export function useCalculatorPrefill(calc: Calculator): {
  values: Partial<Values>;
  ready: boolean;
  saveGoal: (g: NewGoal, o?: { onSuccess?: () => void; onError?: (e: unknown) => void }) => void;
  saving: boolean;
} {
  const wealth = useWealth();
  const txns = useTransactions();
  // Only calculators that read goals (savings-goal) wait for them; a disabled query is never "loading".
  const goals = useGoalsQuery(calc.slug === 'savings-goal');
  const create = useCreateGoal();
  const ready = !calc.prefill || (!wealth.isPending && !txns.isPending && !goals.isLoading);
  const w = wealth.data;
  const t = txns.data;
  const g = goals.data;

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
      monthlySpend: t ? round2(averageMonthlyExpense(t, new Date())) : undefined,
      goals: toPrefillGoals(g ?? []),
      mfSipMonthly: sips.length ? round2(sips.reduce((s, h) => s + (h.sipAmount ?? 0), 0)) : undefined,
    };
    return calc.prefill(data);
  }, [ready, calc, w, t, g]);

  return { values, ready, saveGoal: (goal, o) => create.mutate({ ...goal, icon: '🎯' }, o), saving: create.isPending };
}
