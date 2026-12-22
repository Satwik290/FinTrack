'use client';
import { useState } from 'react';
import { CheckCircle2, Eye, AlertTriangle, CircleDashed } from 'lucide-react';
import { statusMeta, type Tone } from '@/lib/health/view';
import { sectionsOf } from '@/lib/health/sections';
import { SectionList } from './SectionList';
import type { NextAction, Pillar } from '@/lib/health/types';

const ICON = { ok: CheckCircle2, warn: Eye, bad: AlertTriangle, calm: CircleDashed } as const;
const COLOR: Record<Tone, string> = { ok: 'var(--success)', warn: 'var(--warning)', bad: 'var(--danger)', calm: 'var(--text-muted)' };
const BG: Record<Tone, string> = { ok: 'var(--success-bg)', warn: 'var(--warning-bg)', bad: 'var(--danger-bg)', calm: 'var(--track)' };

export function PillarCard({ pillar, onNext }: { pillar: Pillar; onNext: (n: NextAction) => void }) {
  const meta = statusMeta(pillar.status);
  const Icon = ICON[meta.tone];
  const nodata = pillar.status === 'nodata';
  const [open, setOpen] = useState(false);
  const sections = sectionsOf(pillar);
  return (
    <section className="card" aria-labelledby={`hp-${pillar.id}`} style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <h3 id={`hp-${pillar.id}`} style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
          {pillar.name} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>· {pillar.advisor}</span>
        </h3>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: COLOR[meta.tone], background: BG[meta.tone], borderRadius: 999, padding: '4px 10px', whiteSpace: 'nowrap' }}>
          <Icon size={14} aria-hidden /> {meta.label}
        </span>
      </div>
      <p style={{ fontSize: 17, lineHeight: 1.35, color: 'var(--text-primary)', fontFamily: 'var(--font-serif), serif' }}>{pillar.headline}</p>
      {!nodata && pillar.metrics.slice(0, 2).map((m) => (
        <div key={m.label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, borderTop: '1px solid var(--border)', paddingTop: 8 }}>
          <span style={{ color: 'var(--text-muted)' }}>{m.label}</span>
          <span style={{ fontWeight: 600, color: 'var(--text-primary)', textAlign: 'right' }}>{m.value}</span>
        </div>
      ))}
      {pillar.note && <p style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--text-secondary)' }}>{pillar.note}</p>}
      {nodata && pillar.dataNeeded && (
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
          {pillar.dataNeeded.map((d) => <li key={d}>{d}</li>)}
        </ul>
      )}
      {sections.length > 0 && (
        <>
          <button type="button" className="btn btn-sm btn-ghost" aria-expanded={open} aria-controls={`hp-sec-${pillar.id}`}
            style={{ minHeight: 44, alignSelf: 'flex-start' }} onClick={() => setOpen((o) => !o)}>
            {open ? 'Hide details' : 'Open details'}
          </button>
          {open && <div id={`hp-sec-${pillar.id}`}><SectionList sections={sections} onNext={onNext} /></div>}
        </>
      )}
      {pillar.next && (
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => onNext(pillar.next!)}
          style={{ minHeight: 44, alignSelf: 'flex-start', marginTop: 'auto' }}>
          {pillar.next.label}
        </button>
      )}
    </section>
  );
}
