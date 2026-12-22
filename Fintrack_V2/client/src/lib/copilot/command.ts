import api from '@/lib/api';

export type Data = Record<string, string | number>;
export interface Action { type: 'add_transaction' | 'set_budget' | 'create_goal'; currency?: string; data: Data }
export interface Option { label: string; value: string }
export type Fill = { amount?: number; category?: string; title?: string; deadline?: string; date?: string };
export type CommandResult =
  | { kind: 'action'; action: Action; steps: string[]; reply: string }
  | { kind: 'clarify'; missing: string; reply: string; options?: Option[] }
  | { kind: 'none' };

const unwrap = <T,>(r: { data: { data?: T } & T }): T => (r.data?.data ?? r.data) as T;

/** Parse only. Never writes. */
export async function runCommand(text: string, fill?: Fill): Promise<CommandResult> {
  const locale = typeof navigator !== 'undefined' ? navigator.language : undefined;
  return unwrap<CommandResult>(await api.post('/copilot/command', { text, locale, fill }));
}

/** The only call that writes. Only the action card's Confirm button calls it. */
export async function confirmAction(action: Action): Promise<{ record: { id: string } }> {
  const { currency: _c, ...rest } = action;
  void _c;
  return unwrap(await api.post('/copilot/command/confirm', { action: rest }));
}

export const QUERY_KEYS = ['transactions', 'budgets', 'goals', 'health', 'wealth-summary', 'dashboard-insights', 'dashboard-comparisons', 'dashboard-forecast'];
