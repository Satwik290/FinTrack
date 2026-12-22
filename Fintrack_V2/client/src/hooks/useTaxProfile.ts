import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import type { EstateItem, RetirementAccount, TaxProfile } from '@/lib/health/types';
import { unwrapBody } from '@/lib/health/profileView';

const unwrap = <T,>(res: { data?: unknown }): T => unwrapBody(res.data) as T;

/** Each save changes what Money Health can say, so it also refreshes the report. */
function useSaver<V>(key: string, fn: (v: V) => Promise<unknown>, ok: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [key] });
      qc.invalidateQueries({ queryKey: ['health'] });
      toast.success(ok);
    },
    onError: () => toast.error('Could not save. Please try again.'),
  });
}

export const useTaxProfile = () =>
  useQuery<TaxProfile | null>({ queryKey: ['tax-profile'], queryFn: async () => unwrap<TaxProfile | null>(await api.get('/tax-profile')) ?? null });
export const useSaveTaxProfile = () => useSaver<Partial<TaxProfile>>('tax-profile', (v) => api.put('/tax-profile', v), 'Tax details saved');

export const useRetirementAccounts = () =>
  useQuery<RetirementAccount[]>({ queryKey: ['retirement-accounts'], queryFn: async () => unwrap<RetirementAccount[]>(await api.get('/retirement-accounts')) ?? [] });
export const useAddRetirementAccount = () =>
  useSaver<{ type: string; balance: number; monthlyContribution?: number }>('retirement-accounts', (v) => api.post('/retirement-accounts', v), 'Account added');
export const useRemoveRetirementAccount = () => useSaver<string>('retirement-accounts', (id) => api.delete(`/retirement-accounts/${id}`), 'Removed');

export const useEstateItems = () =>
  useQuery<EstateItem[]>({ queryKey: ['estate-items'], queryFn: async () => unwrap<EstateItem[]>(await api.get('/estate-items')) ?? [] });
export const useAddEstateItem = () =>
  useSaver<{ kind: string; label: string; hasNominee?: boolean }>('estate-items', (v) => api.post('/estate-items', v), 'Added');
export const useUpdateEstateItem = () =>
  useSaver<{ id: string; patch: Partial<EstateItem> }>('estate-items', ({ id, patch }) => api.patch(`/estate-items/${id}`, patch), 'Updated');
export const useRemoveEstateItem = () => useSaver<string>('estate-items', (id) => api.delete(`/estate-items/${id}`), 'Removed');
