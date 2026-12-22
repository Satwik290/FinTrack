'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUp, Sparkles } from 'lucide-react';
import api from '@/lib/api';
import { PanelSheet } from './PanelSheet';
import { useDockStore } from '@/store/useDockStore';
import { useSpeechController } from '@/app/(app)/copilot/useSpeechController';
import { CopilotAction } from '@/components/copilot/CopilotAction';
import { useCommandMessages, type ChatMsg } from '@/lib/copilot/useCommandMessages';

const HELLO = "Hi, I'm your Copilot. Ask me about your spending, budgets, goals or investments.";
const PROMPTS = ['How is my portfolio doing?', 'Am I on track with my budget?', "What's my savings rate?"];
// Action chips pre-fill a sentence the command engine understands; the user finishes it.
const STARTERS = [['Add expense', 'Spent  on '], ['Add income', 'Got  from '], ['Set budget', 'Set  budget to '], ['New goal', 'Save  for  by ']];
const SLOW_MS = 20000;

export function CopilotPanel() {
  const open = useDockStore((s) => s.panel === 'copilot');
  const setPanel = useDockStore((s) => s.setPanel);
  const close = useCallback(() => setPanel(null), [setPanel]);
  return (
    <PanelSheet open={open} onClose={close} label="Copilot">
      <CopilotBody onClose={close} />
    </PanelSheet>
  );
}

// Mounted only while the panel is open, so each open starts with a fresh greeting.
function CopilotBody({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [waiting, setWaiting] = useState(false);
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const slow = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onReply = useCallback((reply: string) => {
    if (slow.current) clearTimeout(slow.current);
    setWaiting(false);
    setMessages((m) => [...m, { role: 'copilot', text: reply }]);
  }, []);
  const stopWaiting = useCallback(() => { if (slow.current) clearTimeout(slow.current); setWaiting(false); }, []);
  const { onCommand, clarify } = useCommandMessages(setMessages, stopWaiting);
  const { submitTextQuery } = useSpeechController({ onReply, onCommand, muted: true });
  const inputRef = useRef<HTMLInputElement>(null);

  // A question handed over from another screen (for example an Insights card) is asked once, right after the greeting slot.
  const prefill = useRef(useDockStore.getState().copilotPrefill);
  useEffect(() => {
    const q = prefill.current;
    if (!q) return;
    useDockStore.getState().setCopilotPrefill(null);
    setMessages([{ role: 'copilot', text: HELLO }]);
    ask(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (prefill.current) return;
    let live = true;
    api.get('/copilot/greeting')
      .then((res) => live && setMessages([{ role: 'copilot', text: res.data?.data?.response ?? res.data?.response ?? HELLO }]))
      .catch(() => live && setMessages([{ role: 'copilot', text: HELLO }]));
    return () => { live = false; if (slow.current) clearTimeout(slow.current); };
  }, []);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, waiting]);

  const ask = (q: string) => {
    const t = q.trim();
    if (!t || waiting) return;
    setMessages((m) => [...m, { role: 'user', text: t }]);
    setWaiting(true);
    setText('');
    slow.current = setTimeout(() => {
      setWaiting(false);
      setMessages((m) => [...m, { role: 'copilot', text: 'Copilot is taking too long. Try again.' }]);
    }, SLOW_MS);
    submitTextQuery(t);
  };

  return (
    <div className="ft-cpp">
      <div className="ft-cpp-head">
        <span className="ft-cpp-orb" aria-hidden><Sparkles size={15} /></span>
        <b>Copilot</b>
        <Link href="/copilot" onClick={onClose} className="ft-cpp-link">Open full Copilot</Link>
      </div>
      <div className="ft-cpp-list" role="log" aria-live="polite">
        {messages.map((m, i) => m.flow
          ? <CopilotAction key={i} result={m.flow.result} onClarify={(f) => clarify(m.flow!, f)} />
          : <p key={i} className={`ft-cpp-msg is-${m.role}`}>{m.text}</p>)}
        {waiting && <p className="ft-cpp-msg is-copilot ft-cpp-dots" aria-label="Copilot is thinking"><i /><i /><i /></p>}
        <div ref={endRef} />
      </div>
      {messages.length <= 1 && (
        <div className="ft-cpp-prompts">
          {STARTERS.map(([label, tpl]) => <button key={label} type="button" className="ft-cpp-chip" onClick={() => { setText(tpl); inputRef.current?.focus(); }}>+ {label}</button>)}
          {PROMPTS.map((p) => <button key={p} type="button" className="ft-cpp-chip" onClick={() => ask(p)}>{p}</button>)}
        </div>
      )}
      <form className="ft-cpp-form" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask or tell me…" aria-label="Ask Copilot" maxLength={500} />
        <button type="submit" className="ft-cpp-send" aria-label="Send" disabled={!text.trim() || waiting}><ArrowUp size={18} aria-hidden /></button>
      </form>
    </div>
  );
}
