import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import type { CreditScore, DocumentNote, Profile } from '@/lib/health/types';
import { unwrapBody } from '@/lib/health/profileView';

const unwrap = <T,>(res: { data?: unknown }): T => unwrapBody(res.data) as T;

export function useProfile() {
  return useQuery<Profile | null>({
    queryKey: ['profile'],
    queryFn: async () => unwrap<Profile | null>(await api.get('/profile')) ?? null,
  });
}

/** Every save here changes what Money Health can say, so it also refreshes the report. */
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

export const useSaveProfile = () => useSaver<Partial<Profile>>('profile', (v) => api.put('/profile', v), 'Profile saved');

export function useCreditScores() {
  return useQuery<CreditScore[]>({ queryKey: ['credit-scores'], queryFn: async () => unwrap<CreditScore[]>(await api.get('/credit-scores')) ?? [] });
}
export const useAddCreditScore = () => useSaver<{ score: number }>('credit-scores', (v) => api.post('/credit-scores', v), 'Score added');

export function useDocumentNotes() {
  return useQuery<DocumentNote[]>({ queryKey: ['document-notes'], queryFn: async () => unwrap<DocumentNote[]>(await api.get('/document-notes')) ?? [] });
}
export const useAddDocumentNote = () => useSaver<{ kind: string; location: string }>('document-notes', (v) => api.post('/document-notes', v), 'Saved');
export const useRemoveDocumentNote = () => useSaver<string>('document-notes', (id) => api.delete(`/document-notes/${id}`), 'Removed');
