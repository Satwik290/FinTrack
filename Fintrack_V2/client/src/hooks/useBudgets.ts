'use client';
export { CATEGORY_COLORS } from './useTransactions';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';

export interface Budget {
  id: string;
  category: string;
  limit: number;
  spent: number;
  period: string;
}

// Empty — no mock fallback so real errors surface
export const MOCK_BUDGETS: Budget[] = [];

export function useBudgets() {
  return useQuery<Budget[]>({
    queryKey: ['budgets'],
    queryFn: async () => {
      const res = await api.get('/budgets');
      const data = res.data?.data ?? res.data;
      return Array.isArray(data) ? data : [];
    },
    initialData: undefined,
  });
}

export function useCreateBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Omit<Budget, 'id' | 'spent'>) => {
      const res = await api.post('/budgets', data);
      return res.data?.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] });
      toast.success('Budget saved');
    },
    onError: () => {
      toast.error('Failed to create budget');
    },
  });
}

export function useUpdateBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: { id: string; category: string; limit: number }) => {
      await api.patch(`/budgets/${id}`, patch);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] });
      toast.success('Budget updated');
    },
    onError: () => {
      toast.error("Couldn't update the budget");
    },
  });
}

export function useDeleteBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/budgets/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] });
      toast.success('Budget deleted');
    },
    onError: () => {
      toast.error("Couldn't delete the budget");
    },
  });
}
