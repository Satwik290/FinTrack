'use client';
import { use, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { getCalculator } from '@/lib/calculators';
import CalculatorView from '@/components/calculators/CalculatorView';
import { useCalculatorPrefill, type NewGoal } from '@/hooks/useCalculatorPrefill';
import { dateToIso } from '@/lib/calculators/prefillData';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { Sheet } from '@/components/ui/Sheet';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Calculator } from '@/lib/calculators/types';

/** Confirm sheet: the user can fix the title, amount and date before the goal is created. */
function SaveGoalSheet({ draft, pending, onSave, onClose }: {
  draft: { title: string; target: number; deadline: string }; pending: boolean; onSave: (g: NewGoal) => void; onClose: () => void;
}) {
  const [title, setTitle] = useState(draft.title);
  const [target, setTarget] = useState(String(Math.round(draft.target * 100) / 100));
  const [date, setDate] = useState(draft.deadline.slice(0, 10));
  const [error, setError] = useState<string>();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(target);
    const deadline = dateToIso(date);
    if (!title.trim()) return setError('Give the goal a name.');
    if (!target || !Number.isFinite(amount) || amount <= 0) return setError('Enter a target above zero.');
    if (!deadline) return setError('Pick a valid date.');
    setError(undefined);
    onSave({ title: title.trim(), target: amount, deadline });
  };

  return (
    <Sheet title="Save as goal" onClose={onClose}>
      <form onSubmit={submit} noValidate style={{ display: 'grid', gap: 14 }}>
        <div className="ft-tx-field">
          <label htmlFor="sg-title">Name</label>
          <input id="sg-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="ft-tx-field">
          <label htmlFor="sg-target">Target amount</label>
          <input id="sg-target" type="number" inputMode="decimal" min="0" step="any" value={target} onChange={(e) => setTarget(e.target.value)} />
        </div>
        <div className="ft-tx-field">
          <label htmlFor="sg-date">Deadline</label>
          <input id="sg-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="ft-tx-actions">
          <button type="submit" className="ft-tx-btn is-primary" disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>
          <button type="button" className="ft-tx-btn" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Sheet>
  );
}

function Tool({ calc }: { calc: Calculator }) {
  const { values, ready, saveGoal, saving } = useCalculatorPrefill(calc);
  const [draft, setDraft] = useState<{ title: string; target: number; deadline: string } | null>(null);
  return (
    <div style={{ padding: '24px 16px', maxWidth: 960, margin: '0 auto' }}>
      <Link href="/tools" style={{ fontSize: 14 }}>← All calculators</Link>
      <h1 style={{ fontSize: 24, fontWeight: 600, margin: '8px 0 16px' }}>{calc.title}</h1>
      {ready ? (
        // CalculatorView reads prefill only on mount, so it renders once the data has settled.
        <CalculatorView key={calc.slug} calc={calc} prefill={values} defaultCurrency={DEFAULT_CURRENCY} onSaveGoal={setDraft} />
      ) : (
        <Skeleton style={{ height: 360, borderRadius: 16 }} />
      )}
      {draft && (
        <SaveGoalSheet
          draft={draft}
          pending={saving}
          onClose={() => setDraft(null)}
          onSave={(g) =>
            saveGoal(g, {
              onSuccess: () => { setDraft(null); toast.success('Added to Goals'); },
              onError: () => toast.error('Could not save the goal. Try again.'),
            })
          }
        />
      )}
    </div>
  );
}

export default function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const calc = getCalculator(slug);
  if (!calc) return <div style={{ padding: 24 }}><p>Calculator not found. <Link href="/tools">See all calculators</Link></p></div>;
  return <Tool calc={calc} />;
}
