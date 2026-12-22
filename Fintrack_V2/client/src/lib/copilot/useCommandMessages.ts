'use client';
import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { runCommand, type CommandResult, type Fill } from './command';

export type FlowInfo = { result: Exclude<CommandResult, { kind: 'none' }>; text: string; fill: Fill };
export type ChatMsg = { role: 'user' | 'copilot'; text: string; flow?: FlowInfo };

/** Shared by the dock sheet and the full page: command results become chat messages. */
export function useCommandMessages(setMessages: Dispatch<SetStateAction<ChatMsg[]>>, done?: () => void) {
  const push = useCallback((m: ChatMsg) => setMessages((all) => [...all, m]), [setMessages]);

  /** Typed or spoken text. Returns true when the command engine handled it (otherwise ask the Q&A route). */
  const onCommand = useCallback(async (text: string): Promise<boolean> => {
    const r = await runCommand(text).catch(() => null);
    if (!r || r.kind === 'none') return false;
    push({ role: 'copilot', text: '', flow: { result: r, text, fill: {} } });
    done?.();
    return true;
  }, [push, done]);

  /** The user answered a clarifying question: ask again with what they gave. */
  const clarify = useCallback(async (flow: FlowInfo, answer: Fill) => {
    const fill = { ...flow.fill, ...answer };
    push({ role: 'user', text: String(Object.values(answer)[0]).slice(0, 10) });
    const r = await runCommand(flow.text, fill).catch(() => null);
    if (!r || r.kind === 'none') return push({ role: 'copilot', text: "Sorry, I couldn't use that. Try typing the whole request again." });
    push({ role: 'copilot', text: '', flow: { result: r, text: flow.text, fill } });
  }, [push]);

  return { onCommand, clarify };
}
