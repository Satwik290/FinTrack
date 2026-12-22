'use client';
import { useCallback, type Dispatch, type SetStateAction } from 'react';
import toast from 'react-hot-toast';
import { readText, isImage, MAX_IMAGE_BYTES } from './ocr';
import { runCommand, runDocument, type Advisor, type CommandResult, type Filing, type Fill } from './command';

export type FlowResult = Exclude<CommandResult, { kind: 'none' | 'retake' }>;
export type FlowInfo = { result: FlowResult; text: string; fill: Fill; doc?: { kind: DocKind; text: string } };
export type ChatMsg = { role: 'user' | 'copilot'; text: string; flow?: FlowInfo; handoff?: boolean; file?: { name: string; busy: boolean } };
export type DocKind = 'bill' | 'tax' | 'portfolio';
export interface AdvisorCtx { advisor: Advisor; setAdvisor: (a: Advisor) => void; filing: Filing }

const RETAKE = 'I could not read this reliably. Try a clearer, straight-on photo, or add it by hand.';

/** Shared by the dock sheet and the full page: command results become chat messages. */
export function useCommandMessages(setMessages: Dispatch<SetStateAction<ChatMsg[]>>, ctx: AdvisorCtx, done?: () => void) {
  const { advisor, setAdvisor, filing } = ctx;
  const push = useCallback((m: ChatMsg) => setMessages((all) => [...all, m]), [setMessages]);

  /** Switches advisor when the answer belongs to the other one, and says so. */
  const deliver = useCallback((r: CommandResult, text: string, fill: Fill, doc?: FlowInfo['doc']) => {
    if (r.kind === 'none') return false;
    if (r.kind === 'retake') { push({ role: 'copilot', text: r.reply }); return true; }
    if (r.advisor && r.advisor !== advisor) {
      setAdvisor(r.advisor);
      push({ role: 'copilot', text: `Handing this to your ${r.advisor.toUpperCase()}`, handoff: true });
    }
    push({ role: 'copilot', text: '', flow: { result: r, text, fill, doc } });
    return true;
  }, [advisor, setAdvisor, push]);

  /** Typed or spoken text. Returns true when the rule engine handled it (otherwise ask the Q&A route). */
  const onCommand = useCallback(async (text: string): Promise<boolean> => {
    const r = await runCommand(text, undefined, filing).catch(() => null);
    if (!r || !deliver(r, text, {})) return false;
    done?.();
    return true;
  }, [deliver, filing, done]);

  /** The user answered a clarifying question: ask again with what they gave. */
  const clarify = useCallback(async (flow: FlowInfo, answer: Fill) => {
    const fill = { ...flow.fill, ...answer };
    push({ role: 'user', text: String(Object.values(answer)[0]).slice(0, 10) });
    const r = await (flow.doc ? runDocument(flow.doc.kind, flow.doc.text, fill) : runCommand(flow.text, fill, filing)).catch(() => null);
    if (!r || !deliver(r, flow.text, fill, flow.doc)) push({ role: 'copilot', text: "Sorry, I couldn't use that. Try typing the whole request again." });
  }, [push, deliver, filing]);

  /** A bill, screenshot or document: read on this device, then only the text goes to the rule engine. */
  const onFile = useCallback(async (kind: DocKind, file: File) => {
    if (!isImage(file)) return void toast.error('Send a photo or screenshot (JPG, PNG or WebP). PDFs are not read yet.');
    if (file.size > MAX_IMAGE_BYTES) return void toast.error('That image is too large. Try one under 12 MB.');
    push({ role: 'user', text: '', file: { name: file.name.slice(0, 40), busy: true } });
    try {
      const text = await readText(file);
      setMessages((all) => all.map((m) => (m.file?.busy ? { ...m, file: { ...m.file, busy: false } } : m)));
      const r = await runDocument(kind, text);
      if (!deliver(r, '', {}, { kind, text })) push({ role: 'copilot', text: RETAKE });
    } catch {
      setMessages((all) => all.map((m) => (m.file?.busy ? { ...m, file: { ...m.file, busy: false } } : m)));
      push({ role: 'copilot', text: RETAKE });
    }
  }, [push, setMessages, deliver]);

  return { onCommand, clarify, onFile };
}
