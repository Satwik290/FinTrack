'use client';
import { useEffect, useRef, useState } from 'react';
import { Paperclip, Receipt, TrendingUp, FileText, ChevronsUpDown } from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import { setAiConsent, useAiConsent } from '@/lib/copilot/consent';
import type { Advisor, Filing } from '@/lib/copilot/command';
import type { DocKind } from '@/lib/copilot/useCommandMessages';

const FILING_LABEL: Record<Filing, string> = { salaried: 'Salaried employee', self: 'Self-employed', business: 'Business owner' };
const NEXT: Record<Filing, Filing> = { salaried: 'self', self: 'business', business: 'salaried' };
const FROM_PROFILE: Record<string, Filing> = { salaried: 'salaried', 'self-employed': 'self', self: 'self', business: 'business' };

/** Advisor (CA or CFA) and the "Filing as" profile. The profile starts from the saved income type. */
export function useAdvisor() {
  const [advisor, setAdvisor] = useState<Advisor>('ca');
  const [picked, setPicked] = useState<Filing | null>(null);
  const { data: profile } = useProfile();
  const filing = picked ?? FROM_PROFILE[profile?.incomeType ?? ''] ?? 'salaried';
  return { advisor, setAdvisor, filing, cycleFiling: () => setPicked(NEXT[filing]) };
}

export function AdvisorBar({ advisor, setAdvisor, filing, cycleFiling }: ReturnType<typeof useAdvisor>) {
  const ai = useAiConsent();
  return (
    <div className="ft-cpx-controls">
      <div className="ft-cpx-seg" role="group" aria-label="Choose your advisor">
        {([['ca', 'CA', 'Tax, bills, budgets'], ['cfa', 'CFA', 'Investments, goals']] as const).map(([id, label, hint]) => (
          <button key={id} type="button" aria-pressed={advisor === id} className={advisor === id ? 'is-on' : ''} onClick={() => setAdvisor(id)}>
            <b>{label}</b><span>{hint}</span>
          </button>
        ))}
      </div>
      {advisor === 'ca' && (
        <div className="ft-cpx-filing">
          Filing as
          <button type="button" onClick={cycleFiling} aria-label={`Filing as ${FILING_LABEL[filing]}. Tap to change.`}>
            {FILING_LABEL[filing]} <ChevronsUpDown size={13} aria-hidden />
          </button>
        </div>
      )}
      <label className="ft-cpx-consent">
        <input type="checkbox" checked={ai} onChange={(e) => setAiConsent(e.target.checked)} />
        <span>
          <b>Smart answers for open questions</b>
          <small>{ai ? 'On: a free third-party AI model reads a summary of your numbers with no names (no merchants, funds, lenders or goal names). Actions and tax answers never use it.' : 'Off: open questions get rules-based answers only. Turn on to let a free third-party AI model read a summary of your numbers, with no names.'}</small>
        </span>
      </label>
    </div>
  );
}

export function starterChips(advisor: Advisor, filing: Filing): string[] {
  const ca = { salaried: 'Old or new regime on 14 lakh?', self: 'Do I need to pay advance tax?', business: 'Can I claim a laptop for the business?' }[filing];
  return advisor === 'ca' ? [ca, 'Spent 450 on Swiggy yesterday', 'Set food budget to 8000'] : ['Is my portfolio balanced?', 'Save 3 lakh for emergency fund by december 2027'];
}

const OPTS: { kind: DocKind; label: string; hint: string; Icon: typeof Receipt }[] = [
  { kind: 'bill', label: 'Photo of a bill', hint: 'CA reads the total, GST and merchant', Icon: Receipt },
  { kind: 'portfolio', label: 'Portfolio screenshot', hint: 'CFA lists your holdings', Icon: TrendingUp },
  { kind: 'tax', label: 'Tax document', hint: 'Form 16 or salary slip, as a photo', Icon: FileText },
];

/** Paperclip button with the three upload choices. Text is read on this device; the image is not uploaded. */
export function AttachMenu({ onFile, disabled }: { onFile: (kind: DocKind, file: File) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const kind = useRef<DocKind>('bill');
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open]);
  return (
    <>
      {open && (
        <div role="menu" aria-label="Add a file" className="ft-cpx-tray">
          {OPTS.map(({ kind: k, label, hint, Icon }) => (
            <button key={k} type="button" role="menuitem" onClick={() => { kind.current = k; setOpen(false); input.current?.click(); }}>
              <span aria-hidden><Icon size={18} /></span><span><b>{label}</b><small>{hint}</small></span>
            </button>
          ))}
          <p>Text is read on your device. The picture is never uploaded.</p>
        </div>
      )}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(kind.current, f); }} />
      <button type="button" className="ft-cpx-attach" disabled={disabled} aria-label="Add a bill, screenshot or document" aria-expanded={open} onClick={() => setOpen((o) => !o)}><Paperclip size={20} aria-hidden /></button>
    </>
  );
}
