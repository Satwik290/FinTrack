'use client';
import { useState } from 'react';
import type { Range } from '@/lib/dashboard/period';
import type { Kind } from '@/lib/transactions/filters';
import { RANGES } from './SearchBar';

const KINDS: { id: Kind; label: string }[] = [{ id: 'all', label: 'All' }, { id: 'expense', label: 'Spent' }, { id: 'income', label: 'Earned' }];
const SHOWN = 5;

export function FilterChips({ kind, onKind, category, onCategory, categories, range, onRange, isPhone }: {
  kind: Kind; onKind: (k: Kind) => void;
  category: string | null; onCategory: (c: string | null) => void;
  categories: string[];
  range: Range; onRange: (r: Range) => void;
  isPhone: boolean;
}) {
  const [all, setAll] = useState(false);
  const visible = all ? categories : categories.slice(0, SHOWN);
  // keep a selected category visible even when it sits beyond the first few
  if (category && !visible.includes(category) && categories.includes(category)) visible.push(category);
  const more = categories.length - visible.length;
  const next = RANGES[(RANGES.findIndex((r) => r.id === range) + 1) % RANGES.length];

  return (
    <div className="ft-tx-chips" role="group" aria-label="Filters">
      {isPhone && (
        <button className="ft-tx-chip is-range" onClick={() => onRange(next.id)} aria-label={`Range ${RANGES.find((r) => r.id === range)?.label}, tap for ${next.label}`}>
          Range · {RANGES.find((r) => r.id === range)?.label}
        </button>
      )}
      {KINDS.map((k) => (
        <button key={k.id} className={`ft-tx-chip${kind === k.id ? ' is-on' : ''}`} aria-pressed={kind === k.id} onClick={() => onKind(k.id)}>
          {k.label}
        </button>
      ))}
      <span className="ft-tx-chip-sep" aria-hidden />
      {visible.map((c) => (
        <button key={c} className={`ft-tx-chip${category === c ? ' is-on' : ''}`} aria-pressed={category === c} onClick={() => onCategory(category === c ? null : c)}>
          {c}
        </button>
      ))}
      {more > 0 && <button className="ft-tx-chip" onClick={() => setAll(true)}>+ {more}</button>}
    </div>
  );
}
