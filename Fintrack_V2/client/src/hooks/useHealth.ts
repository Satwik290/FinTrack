import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import type { HealthReport } from '@/lib/health/types';

export function useHealth() {
  return useQuery<HealthReport>({
    queryKey: ['health'],
    queryFn: async () => {
      const res = await api.get('/health');
      return res.data?.data ?? res.data;
    },
    staleTime: 5 * 60_000,
  });
}
