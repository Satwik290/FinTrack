'use client';
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import type { Section } from '@/lib/wealth/section';

const ORDER: Section[] = ['front', 'markets', 'debt', 'cover'];
const LABEL: Record<Section, string> = { front: 'Front', markets: 'Markets', debt: 'Debt', cover: 'Cover' };

interface Props { section: Section; onSection: (s: Section) => void; header?: ReactNode; children: Record<Section, ReactNode> }

export function PhoneSections({ section, onSection, header, children }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const idx = ORDER.indexOf(section);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    const panel = document.getElementById(`wp-panel-${section}`);
    const t = track.current;
    if (!panel || !t) return;
    const fit = () => { t.style.height = `${panel.offsetHeight}px`; };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(panel);
    return () => ro.disconnect();
  }, [section]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const target = idx * el.clientWidth;
    if (Math.abs(el.scrollLeft - target) > 4) el.scrollTo({ left: target, behavior: 'smooth' });
  }, [idx]);

  const settle = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const el = track.current;
      if (!el) return;
      const i = Math.round(el.scrollLeft / el.clientWidth);
      if (ORDER[i] && i !== idx) onSection(ORDER[i]);
    }, 120);
  };

  const key = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const next = ORDER[(idx + d + ORDER.length) % ORDER.length];
    onSection(next);
    document.getElementById(`wp-tab-${next}`)?.focus();
  };

  return (
    <>
      <div className="wp-sticky">
        {header}
        <div role="tablist" aria-label="Sections" className="wp-chips" onKeyDown={key} style={{ padding: '8px 0' }}>
          {ORDER.map((s) => (
            <button key={s} id={`wp-tab-${s}`} type="button" role="tab" className="wp-chip" aria-selected={s === section}
              aria-controls={`wp-panel-${s}`} tabIndex={s === section ? 0 : -1} onClick={() => onSection(s)}>{LABEL[s]}</button>
          ))}
        </div>
      </div>
      <div className="wp-phone" ref={track} onScroll={settle}>
        {ORDER.map((s) => (
          <div key={s} id={`wp-panel-${s}`} role="tabpanel" aria-labelledby={`wp-tab-${s}`} hidden={false}>{children[s]}</div>
        ))}
      </div>
      <div className="wp-pager" aria-hidden>A{idx + 1} {ORDER.map((s) => (s === section ? '●' : '○')).join(' ')}</div>
    </>
  );
}
