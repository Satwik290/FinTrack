'use client';
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAddCreditScore, useAddDocumentNote, useCreditScores, useDocumentNotes, useRemoveDocumentNote } from '@/hooks/useProfile';
import { DOC_KINDS } from '@/lib/health/profileView';

const label = (k: string) => DOC_KINDS.find(([id]) => id === k)?.[1] ?? k;

export function RecordsList() {
  const notes = useDocumentNotes();
  const scores = useCreditScores();
  const addNote = useAddDocumentNote();
  const addScore = useAddCreditScore();
  const remove = useRemoveDocumentNote();
  const [kind, setKind] = useState('will');
  const [where, setWhere] = useState('');
  const [score, setScore] = useState('');
  const latest = scores.data?.[0];

  return (
    <div style={{ paddingBottom: 18 }}>
      <p className="ft-st-label" style={{ paddingTop: 18 }}>Where your papers are</p>
      <p className="ft-st-hint">Write where each paper is kept, such as &ldquo;locker at the bank&rdquo;. We store the place only, never the document.</p>
      <ul style={{ listStyle: 'none', padding: 0, margin: '12px 0' }}>
        {(notes.data ?? []).map((n) => (
          <li key={n.id} className="ft-st-row">
            <span className="ft-st-text"><span className="ft-st-label">{label(n.kind)}</span><span className="ft-st-hint" style={{ display: 'block' }}>{n.location}</span></span>
            <button type="button" className="ft-tx-btn" aria-label={`Remove ${label(n.kind)} note`} onClick={() => remove.mutate(n.id)}><Trash2 size={15} /></button>
          </li>
        ))}
      </ul>
      <form
        className="ft-tx-form"
        onSubmit={(e) => { e.preventDefault(); addNote.mutate({ kind, location: where.trim() }, { onSuccess: () => setWhere('') }); }}
      >
        <div className="ft-tx-field">
          <label htmlFor="rn-kind">Paper</label>
          <select id="rn-kind" value={kind} onChange={(e) => setKind(e.target.value)}>{DOC_KINDS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
        </div>
        <div className="ft-tx-field">
          <label htmlFor="rn-where">Where is it kept?</label>
          <input id="rn-where" maxLength={200} value={where} onChange={(e) => setWhere(e.target.value)} />
        </div>
        <button type="submit" className="ft-tx-btn is-primary" disabled={!where.trim() || addNote.isPending}>Add note</button>
      </form>

      <p className="ft-st-label" style={{ paddingTop: 28 }}>Credit score</p>
      <p className="ft-st-hint">{latest ? `Latest: ${latest.score} (${latest.bureau}). Add a new one whenever you check.` : 'Add your latest score from your credit bureau. Free checks are available from the bureau itself.'}</p>
      <form
        className="ft-tx-form"
        style={{ marginTop: 12 }}
        onSubmit={(e) => { e.preventDefault(); addScore.mutate({ score: Number(score) }, { onSuccess: () => setScore('') }); }}
      >
        <div className="ft-tx-field">
          <label htmlFor="cs-score">Score (300 to 900)</label>
          <input id="cs-score" type="number" inputMode="numeric" min={300} max={900} value={score} onChange={(e) => setScore(e.target.value)} />
        </div>
        <button type="submit" className="ft-tx-btn is-primary" disabled={!score || addScore.isPending}>Add score</button>
      </form>
    </div>
  );
}
