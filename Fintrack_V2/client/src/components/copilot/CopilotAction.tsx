'use client';
import { useEffect, useReducer, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Check } from 'lucide-react';
import api from '@/lib/api';
import { confirmAction, QUERY_KEYS, type Action, type CommandResult, type Fill } from '@/lib/copilot/command';
import { next, start, undoPath } from '@/lib/copilot/flow';

type Result = Extract<CommandResult, { kind: 'action' | 'clarify' }>;
const UNDO_MS = 60_000;
const TITLES = { add_transaction: 'Add transaction', set_budget: 'Set budget', create_goal: 'New goal' } as const;
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// [data key, label, input type]
const FIELDS: Record<Action['type'], [string, string, string][]> = {
  add_transaction: [['amount', 'Amount', 'number'], ['category', 'Category', 'text'], ['merchant', 'Merchant', 'text'], ['date', 'Date', 'date']],
  set_budget: [['limit', 'Limit', 'number'], ['category', 'Category', 'text']],
  create_goal: [['target', 'Target', 'number'], ['title', 'Goal', 'text'], ['deadline', 'Deadline', 'date']],
};

function useTyped(text: string) {
  const [n, setN] = useState(() => (reduced() ? text.length : 0));
  useEffect(() => {
    if (n >= text.length) return;
    const id = setTimeout(() => setN(n + 2), 14);
    return () => clearTimeout(id);
  }, [n, text]);
  return reduced() ? text : text.slice(0, n);
}

export function CopilotAction({ result, onClarify }: { result: Result; onClarify: (fill: Fill) => void }) {
  return result.kind === 'clarify' ? <Clarify result={result} onClarify={onClarify} /> : <Card result={result} />;
}

function Clarify({ result, onClarify }: { result: Extract<Result, { kind: 'clarify' }>; onClarify: (f: Fill) => void }) {
  const [v, setV] = useState('');
  const m = result.missing;
  const send = (value: string) => {
    const t = value.trim();
    if (!t) return;
    if (m === 'amount') onClarify({ amount: Number(t.replace(/,/g, '')) });
    else if (m === 'deadline' || m === 'date') onClarify({ [m]: t });
    else onClarify({ [m]: t } as Fill);
  };
  const type = m === 'amount' ? 'number' : m === 'deadline' || m === 'date' ? 'date' : 'text';
  return (
    <div className="ft-cpa" role="group" aria-label="Copilot needs one detail">
      <p className="ft-cpa-reply">{useTyped(result.reply)}</p>
      <div className="ft-cpp-prompts">
        {result.options?.map((o) => <button key={o.value} type="button" className="ft-cpp-chip" onClick={() => send(o.value)}>{o.label}</button>)}
      </div>
      <form className="ft-cpa-row" onSubmit={(e) => { e.preventDefault(); send(v); }}>
        <input className="ft-cpa-in" type={type} inputMode={type === 'number' ? 'decimal' : undefined} value={v} onChange={(e) => setV(e.target.value)} aria-label={`Your answer: ${m}`} />
        <button type="submit" className="ft-cpa-btn" disabled={!v.trim()}>Use this</button>
      </form>
    </div>
  );
}

function Card({ result }: { result: Extract<Result, { kind: 'action' }> }) {
  const qc = useQueryClient();
  const [flow, dispatch] = useReducer(next, undefined, () => start(result.steps.length, reduced()));
  const [action, setAction] = useState<Action>(result.action);
  const [editing, setEditing] = useState(false);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const reply = useTyped(flow.stage === 'steps' ? '' : result.reply);

  useEffect(() => {
    if (flow.stage !== 'steps') return;
    const id = setTimeout(() => dispatch({ t: 'tick' }), 150);
    return () => clearTimeout(id);
  }, [flow]);

  const refresh = () => QUERY_KEYS.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));

  const confirm = async () => {
    dispatch({ t: 'confirm' });
    try {
      const { record } = await confirmAction(action);
      setRecordId(record.id);
      setCanUndo(true);
      setTimeout(() => setCanUndo(false), UNDO_MS);
      dispatch({ t: 'saved' });
      refresh();
    } catch {
      dispatch({ t: 'fail' });
      toast.error('Could not save. Check the details and try again.');
    }
  };

  const undo = async () => {
    if (!recordId) return;
    setCanUndo(false);
    try {
      await api.delete(undoPath(action.type, recordId));
      refresh();
      toast.success('Undone');
    } catch {
      toast.error('Could not undo. Remove it from its page.');
    }
  };

  const set = (key: string, type: string, raw: string) =>
    setAction((a) => ({ ...a, data: { ...a.data, [key]: type === 'number' ? Number(raw) : type === 'date' && key === 'deadline' ? `${raw}T00:00:00.000Z` : raw } }));

  if (flow.stage === 'dismissed') return <p className="ft-cpa-note">Cancelled. Nothing was saved.</p>;
  const d = action.data;
  const sym = { INR: '₹', USD: '$', EUR: '€', GBP: '£' }[action.currency ?? ''] ?? '';
  const busy = flow.stage === 'saving';

  return (
    <div className="ft-cpa" role="group" aria-label={`${TITLES[action.type]} preview`}>
      <ol className="ft-cpa-steps" aria-label="What Copilot understood">
        {result.steps.slice(0, flow.shown).map((s) => <li key={s}><Check size={13} aria-hidden /> {s}</li>)}
      </ol>
      {flow.stage !== 'steps' && (
        <>
          <p className="ft-cpa-reply">{reply}</p>
          <div className="ft-cpa-card">
            <b className="ft-cpa-title">{TITLES[action.type]}</b>
            {editing ? (
              <div className="ft-cpa-fields">
                {FIELDS[action.type].map(([k, label, type]) => (
                  <label key={k} className="ft-cpa-field">{label}
                    <input className="ft-cpa-in" type={type} step={type === 'number' ? 'any' : undefined} min={type === 'number' ? 0 : undefined}
                      max={k === 'date' ? new Date().toISOString().slice(0, 10) : undefined}
                      value={type === 'date' ? String(d[k] ?? '').slice(0, 10) : String(d[k] ?? '')} onChange={(e) => set(k, type, e.target.value)} />
                  </label>
                ))}
              </div>
            ) : (
              <dl className="ft-cpa-sum">
                {FIELDS[action.type].map(([k, label, type]) => (
                  <div key={k}><dt>{label}</dt><dd>{type === 'number' ? `${sym}${Number(d[k]).toLocaleString()}` : type === 'date' ? String(d[k] ?? '').slice(0, 10) : String(d[k] ?? '')}</dd></div>
                ))}
              </dl>
            )}
            {flow.stage === 'saved' ? (
              <div className="ft-cpa-row">
                <span className="ft-cpa-ok"><Check size={15} aria-hidden /> Saved</span>
                {canUndo && <button type="button" className="ft-cpa-btn is-ghost" onClick={undo}>Undo</button>}
              </div>
            ) : (
              <div className="ft-cpa-row">
                <button type="button" className="ft-cpa-btn" autoFocus onClick={confirm} disabled={busy}>{busy ? 'Saving…' : flow.stage === 'failed' ? 'Retry' : 'Confirm'}</button>
                <button type="button" className="ft-cpa-btn is-ghost" onClick={() => setEditing((e) => !e)} disabled={busy}>{editing ? 'Done' : 'Edit'}</button>
                <button type="button" className="ft-cpa-btn is-ghost" onClick={() => dispatch({ t: 'dismiss' })} disabled={busy} aria-label="Cancel">✕</button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
