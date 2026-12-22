'use client';
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAddEstateItem, useEstateItems, useRemoveEstateItem, useUpdateEstateItem } from '@/hooks/useTaxProfile';

const KINDS: [string, string][] = [['will', 'Will'], ['bank', 'Bank account'], ['mutual-fund', 'Mutual fund folio'], ['demat', 'Demat account'], ['insurance', 'Insurance policy'], ['epf', 'EPF / PPF / NPS']];

export function EstateChecklist() {
  const items = useEstateItems();
  const add = useAddEstateItem();
  const update = useUpdateEstateItem();
  const remove = useRemoveEstateItem();
  const [kind, setKind] = useState('bank');
  const [label, setLabel] = useState('');

  return (
    <div style={{ paddingBottom: 18 }}>
      <p className="ft-st-hint" style={{ paddingTop: 18 }}>List each account and whether it has a nominee, and whether you have a will. We never store account numbers. Rules on wills and nominees vary, confirm with your CA or a lawyer.</p>
      <ul style={{ listStyle: 'none', padding: 0, margin: '12px 0' }}>
        {(items.data ?? []).map((i) => (
          <li key={i.id} className="ft-st-row">
            <span className="ft-st-text"><span className="ft-st-label">{i.label}</span><span className="ft-st-hint" style={{ display: 'block' }}>{KINDS.find(([k]) => k === i.kind)?.[1] ?? i.kind}</span></span>
            {i.kind !== 'will' && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
                <input type="checkbox" checked={i.hasNominee} style={{ width: 24, height: 24 }}
                  onChange={(e) => update.mutate({ id: i.id, patch: { hasNominee: e.target.checked } })} />
                <span className="ft-st-hint">Has a nominee</span>
              </label>
            )}
            <button type="button" className="ft-tx-btn" aria-label={`Remove ${i.label}`} onClick={() => remove.mutate(i.id)}><Trash2 size={15} /></button>
          </li>
        ))}
      </ul>
      <form className="ft-tx-form" onSubmit={(e) => { e.preventDefault(); add.mutate({ kind, label: label.trim() }, { onSuccess: () => setLabel('') }); }}>
        <div className="ft-tx-field"><label htmlFor="es-kind">Type</label>
          <select id="es-kind" value={kind} onChange={(e) => setKind(e.target.value)}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div className="ft-tx-field"><label htmlFor="es-label">Name (for example, HDFC savings)</label>
          <input id="es-label" maxLength={80} value={label} onChange={(e) => setLabel(e.target.value)} /></div>
        <button type="submit" className="ft-tx-btn is-primary" disabled={!label.trim() || add.isPending}>Add to checklist</button>
      </form>
    </div>
  );
}
