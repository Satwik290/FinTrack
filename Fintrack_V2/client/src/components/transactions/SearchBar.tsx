'use client';
import { useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import { useDashboardStore } from '@/hooks/useDashboard';
import type { Range } from '@/lib/dashboard/period';

export const RANGES: { id: Range; label: string }[] = [
  { id: '1M', label: '1M' }, { id: '3M', label: '3M' }, { id: '1Y', label: '1Y' }, { id: 'ALL', label: 'All' },
];

export function SearchBar({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const range = useDashboardStore((s) => s.range);
  const setRange = useDashboardStore((s) => s.setRange);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      e.preventDefault();
      ref.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="ft-tx-searchrow">
      <label className="ft-tx-search">
        <Search size={18} aria-hidden />
        <input
          ref={ref}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') { onChange(''); ref.current?.blur(); }
          }}
          placeholder="Search merchant, note or amount"
          aria-label="Search payments"
          aria-keyshortcuts="/"
        />
        <kbd aria-hidden>/</kbd>
      </label>
      <div className="ft-range ft-tx-range" role="radiogroup" aria-label="Period">
        {RANGES.map((r) => (
          <button key={r.id} role="radio" aria-checked={range === r.id} className={range === r.id ? 'is-active' : ''} onClick={() => setRange(r.id)}>
            {r.label}
          </button>
        ))}
      </div>
    </div>
  );
}
