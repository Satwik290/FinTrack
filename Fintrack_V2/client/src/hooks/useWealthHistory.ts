'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import type { Range } from '@/lib/dashboard/period';

export interface HistoryPoint {
  timestamp: string;
  netWorth: number;
  totalAssets: number;
  totalLiabilities: number;
}

/** Monthly net-worth snapshots from GET /wealth/history, oldest first. */
export function useWealthHistory(range: Range) {
  return useQuery<HistoryPoint[]>({
    queryKey: ['wealth-history', range],
    queryFn: async () => {
      const res = await api.get('/wealth/history', { params: { range } });
      const data = res.data?.data ?? res.data;
      return Array.isArray(data) ? data : [];
    },
    staleTime: 10 * 60_000,
    placeholderData: keepPreviousData, // the old chart stays up while another range loads
  });
}
