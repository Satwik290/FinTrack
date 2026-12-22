// Pure state machine for one copilot action card. A write only starts from `ready` on an explicit confirm.
export type Stage = 'steps' | 'ready' | 'saving' | 'saved' | 'failed' | 'dismissed';
export interface Flow { stage: Stage; shown: number; total: number }
export type FlowEvent = { t: 'tick' } | { t: 'confirm' } | { t: 'saved' } | { t: 'fail' } | { t: 'dismiss' } | { t: 'skip' };

export const start = (total: number, reduced: boolean): Flow => ({ stage: reduced ? 'ready' : 'steps', shown: reduced ? total : 0, total });

export function next(f: Flow, e: FlowEvent): Flow {
  switch (e.t) {
    case 'tick': return f.stage !== 'steps' ? f : f.shown + 1 >= f.total ? { ...f, shown: f.total, stage: 'ready' } : { ...f, shown: f.shown + 1 };
    case 'skip': return f.stage === 'steps' ? { ...f, shown: f.total, stage: 'ready' } : f;
    case 'confirm': return f.stage === 'ready' || f.stage === 'failed' ? { ...f, stage: 'saving' } : f;
    case 'saved': return f.stage === 'saving' ? { ...f, stage: 'saved' } : f;
    case 'fail': return f.stage === 'saving' ? { ...f, stage: 'failed' } : f;
    case 'dismiss': return f.stage === 'saved' || f.stage === 'saving' ? f : { ...f, stage: 'dismissed' };
  }
}

export const undoPath = (type: string, id: string) =>
  `/${type === 'add_transaction' ? 'transactions' : type === 'set_budget' ? 'budgets' : 'goals'}/${encodeURIComponent(id)}`;
