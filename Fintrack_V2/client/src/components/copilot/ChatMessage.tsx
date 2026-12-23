'use client';
import { Loader2, Image as ImageIcon } from 'lucide-react';
import { CopilotAction } from './CopilotAction';
import { useDashboardStore } from '@/hooks/useDashboard';
import { maskMoney } from '@/lib/format';
import type { ChatMsg, FlowInfo } from '@/lib/copilot/useCommandMessages';
import type { Fill } from '@/lib/copilot/command';

/** One chat row for both the dock sheet and the full page. `cls` is the screen's own bubble class. */
export function ChatMessage({ m, cls, onClarify }: { m: ChatMsg; cls: string; onClarify: (flow: FlowInfo, f: Fill) => void }) {
  const masked = useDashboardStore((s) => s.isMasked);
  if (m.flow) return <CopilotAction result={m.flow.result} onClarify={(f) => onClarify(m.flow!, f)} />;
  if (m.handoff) return <p className="ft-cpx-handoff" role="status"><span />{m.text}<span /></p>;
  if (m.file) {
    return (
      <p className="ft-cpx-file is-user">
        <span aria-hidden>{m.file.busy ? <Loader2 size={18} className="ft-cpx-spin" /> : <ImageIcon size={18} />}</span>
        <span><b>{m.file.name}</b><small>{m.file.busy ? 'Reading on this device…' : 'Read on this device'}</small></span>
      </p>
    );
  }
  return <p className={`${cls} is-${m.role}`}>{maskMoney(m.text ?? '', masked)}</p>;
}
