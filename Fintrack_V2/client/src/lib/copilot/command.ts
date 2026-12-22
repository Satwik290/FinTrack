import api from '@/lib/api';

export type Data = Record<string, string | number>;
export interface Action { type: 'add_transaction' | 'set_budget' | 'create_goal'; currency?: string; data: Data }
export interface Option { label: string; value: string }
export type Fill = { amount?: number; category?: string; title?: string; deadline?: string; date?: string };
export type Advisor = 'ca' | 'cfa';
export type Filing = 'salaried' | 'self' | 'business';
export interface Card {
  tag: string; big: string; sub: string;
  cols?: { h: string; v: string; s: string; best?: boolean }[];
  bar?: { n: number; l: string; tone: number }[];
  rows: { k: string; v: string }[];
  note: string;
}
export type CommandResult =
  | { kind: 'action'; action: Action; steps: string[]; reply: string; advisor?: Advisor }
  | { kind: 'clarify'; missing: string; reply: string; options?: Option[]; advisor?: Advisor }
  | { kind: 'answer'; advisor: Advisor; steps: string[]; card: Card }
  | { kind: 'retake'; reply: string }
  | { kind: 'none' };

const unwrap = <T,>(r: { data: { data?: T } & T }): T => (r.data?.data ?? r.data) as T;

/** Parse only. Never writes. */
export async function runCommand(text: string, fill?: Fill, filing?: Filing): Promise<CommandResult> {
  const locale = typeof navigator !== 'undefined' ? navigator.language : undefined;
  return unwrap<CommandResult>(await api.post('/copilot/command', { text, locale, fill, filing }));
}

/** Text that was read on this device from a photo. The image itself is never uploaded. */
export async function runDocument(kind: 'bill' | 'tax' | 'portfolio', text: string, fill?: Fill): Promise<CommandResult> {
  return unwrap<CommandResult>(await api.post('/copilot/command/document', { kind, text: text.slice(0, 20000), fill }));
}

/** The only call that writes. Only the action card's Confirm button calls it. */
export async function confirmAction(action: Action): Promise<{ record: { id: string } }> {
  const { currency: _c, ...rest } = action;
  void _c;
  return unwrap(await api.post('/copilot/command/confirm', { action: rest }));
}

export const QUERY_KEYS = ['transactions', 'budgets', 'goals', 'health', 'wealth-summary', 'dashboard-insights', 'dashboard-comparisons', 'dashboard-forecast'];
