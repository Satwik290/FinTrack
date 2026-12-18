'use client';
import { useEffect, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';

/** Side sheet (bottom sheet on phones). Mount it only while open, so its form starts fresh. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const id = useId();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      <div className="ft-sheet-scrim" onClick={onClose} aria-hidden />
      <div className="ft-tx-sheet" role="dialog" aria-modal="true" aria-labelledby={id}>
        <div className="ft-sheet-grip ft-tx-grip" />
        <div className="ft-tx-sheet-head">
          <h2 id={id}>{title}</h2>
          <button className="ft-iconbtn" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        {children}
      </div>
    </>
  );
}
