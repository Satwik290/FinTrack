'use client';
import { Eye, EyeOff, RefreshCw, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useWealth } from '@/hooks/usewealth';
import { useDashboardStore } from '@/hooks/useDashboard';
import { useAppStore } from '@/store/useAppStore';
import type { Range } from '@/lib/dashboard/period';
import { CopilotOmnibar } from './CopilotOmnibar';

const RANGES: { id: Range; label: string }[] = [
  { id: '1M', label: '1M' }, { id: '3M', label: '3M' }, { id: '1Y', label: '1Y' }, { id: 'ALL', label: 'All' },
];

export function DashboardHeader() {
  const user = useAppStore((s) => s.user);
  const { isMasked, togglePrivacyMode, range, setRange } = useDashboardStore();
  const { refetch, isFetching } = useWealth();
  const router = useRouter();

  const name = user?.name?.split(' ')[0] ?? user?.email?.split('@')[0] ?? 'there';
  const hr = new Date().getHours();
  const greeting = hr < 5 ? 'Good night' : hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="ft-dhead">
      <h1 className="ft-greet">
        {greeting}, <em>{name}</em>.
      </h1>
      <div className="ft-dhead-actions">
        <div className="ft-range" role="radiogroup" aria-label="Period">
          {RANGES.map((r) => (
            <button key={r.id} role="radio" aria-checked={range === r.id} className={range === r.id ? 'is-active' : ''} onClick={() => setRange(r.id)}>
              {r.label}
            </button>
          ))}
        </div>
        <CopilotOmnibar />
        <button className="ft-iconbtn" onClick={() => router.push('/transactions?add=1')} aria-label="Add transaction"><Plus size={16} /></button>
        <button className="ft-iconbtn" onClick={() => refetch()} aria-label="Refresh"><RefreshCw size={15} className={isFetching ? 'ft-spin' : ''} /></button>
        <button className="ft-iconbtn" onClick={togglePrivacyMode} aria-pressed={isMasked} aria-label={isMasked ? 'Show amounts' : 'Hide amounts'}>
          {isMasked ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
    </div>
  );
}
