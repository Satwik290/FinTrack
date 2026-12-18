'use client';
import { useEffect, useRef, useState } from 'react';
import { useScrollLock } from '@/components/ui/useScrollLock';
import { AssetForm, FundForm, LoanForm, PolicyForm, StockForm } from './forms';

export type AddKind = 'stock' | 'fund' | 'sip' | 'asset' | 'loan' | 'policy';
const KINDS: [AddKind, string][] = [['stock', 'Stock'], ['fund', 'Fund'], ['sip', 'SIP'], ['asset', 'Asset'], ['loan', 'Loan'], ['policy', 'Policy']];

export function AddSheet({ open, kind, onClose }: { open: boolean; kind: AddKind | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState<AddKind | null>(null);
  const current = kind ?? picked;
  useScrollLock(open);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const done = () => { setPicked(null); onClose(); };
  return (
    <dialog ref={ref} className="wp-sheet ft-paper" aria-label="Add to your paper" onClose={done}
      onClick={(e) => e.target === ref.current && done()}>
      <div>
        {open && (current === null ? (
          <>
            <h3 className="wp-sec" style={{ fontSize: 26 }}>What are we adding?</h3>
            <div className="wp-chips" style={{ flexWrap: 'wrap' }}>
              {KINDS.map(([k, l]) => <button key={k} type="button" className="wp-chip" onClick={() => setPicked(k)}>{l}</button>)}
            </div>
          </>
        ) : (
          <>
            <h3 className="wp-sec" style={{ fontSize: 26 }}>Add {KINDS.find(([k]) => k === current)![1].toLowerCase()}</h3>
            {current === 'stock' && <StockForm onDone={done} />}
            {(current === 'fund' || current === 'sip') && <FundForm sip={current === 'sip'} onDone={done} />}
            {current === 'asset' && <AssetForm onDone={done} />}
            {current === 'loan' && <LoanForm onDone={done} />}
            {current === 'policy' && <PolicyForm onDone={done} />}
          </>
        ))}
      </div>
    </dialog>
  );
}
