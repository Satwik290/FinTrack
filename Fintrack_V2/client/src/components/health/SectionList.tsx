'use client';
import { CheckCircle2, Eye, AlertTriangle, CircleDashed } from 'lucide-react';
import { statusMeta, type Tone } from '@/lib/health/view';
import { needsDetails } from '@/lib/health/sections';
import type { NextAction, Section } from '@/lib/health/types';

const ICON = { ok: CheckCircle2, warn: Eye, bad: AlertTriangle, calm: CircleDashed } as const;

export function SectionList({ sections, onNext }: { sections: Section[]; onNext: (n: NextAction) => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {sections.map((s) => {
        const meta = statusMeta(s.status);
        const tone: Tone = meta.tone;
        const Icon = ICON[tone];
        return (
          <div key={s.id} style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <p style={{ fontSize: 13, fontWeight: 600, display: 'flex', gap: 6, alignItems: 'center' }}>
              <Icon size={14} aria-hidden /> {s.title} <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>· {meta.label}</span>
            </p>
            <p style={{ fontSize: 15, lineHeight: 1.4, margin: '4px 0' }}>{s.headline}</p>
            {s.metrics.map((m) => (
              <div key={m.label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>{m.label}</span><span style={{ fontWeight: 600 }}>{m.value}</span>
              </div>
            ))}
            {s.note && <p style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--text-secondary)', marginTop: 6 }}>{s.note}</p>}
            {needsDetails(s) && <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)' }}>{s.dataNeeded!.map((d) => <li key={d}>{d}</li>)}</ul>}
            {s.next && (
              <button type="button" className="btn btn-sm btn-ghost" style={{ minHeight: 44 }} onClick={() => onNext(s.next!)}>
                {needsDetails(s) ? 'Add your details' : s.next.label}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
