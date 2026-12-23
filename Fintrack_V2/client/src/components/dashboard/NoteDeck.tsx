'use client';
import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { maskMoney } from '@/lib/format';
import { useInsights, useDashboardStore, type InsightAlert } from '@/hooks/useDashboard';
import { hashSeed, mulberry32 } from '@/lib/dashboard/seed';
import { Card } from './Card';
import { useIsPhone } from './useIsPhone';

const ORDER = { danger: 0, warning: 1, info: 2, success: 3 } as const;
const CALM: InsightAlert = { id: 'calm', type: 'tip', severity: 'success', title: 'Nothing needs your attention.', body: 'Your money is quiet today.' };
const NUM = /[₹$€£]?\d[\d,.]*\s?[%×x]?/;

function angle(id: string) {
  const r = mulberry32(hashSeed(id))();
  const mag = 1 + r * 4; // 1–5°
  return (hashSeed(id + 's') % 2 ? 1 : -1) * mag;
}

function Headline({ text, animate }: { text: string; animate: boolean }) {
  const m = text.match(NUM);
  if (!m || m.index === undefined) return <>{text}</>;
  const [pre, num, post] = [text.slice(0, m.index), m[0].trim(), text.slice(m.index + m[0].trim().length)];
  return (
    <>
      {pre}
      <span className="ft-note-num">
        {num}
        <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden>
          <motion.path
            d="M2 6 C 20 2, 40 9, 60 5 S 90 3, 98 6"
            fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round"
            initial={{ pathLength: animate ? 0 : 1 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
      </span>
      {post}
    </>
  );
}

export function NoteDeck() {
  const masked = useDashboardStore((st) => st.isMasked);
  const reduce = useReducedMotion() ?? false;
  const isPhone = useIsPhone();
  const dismissed = useDashboardStore((s) => s.dismissedInsights);
  const { data = [] } = useInsights();
  const real = data
    .filter((i) => !dismissed.includes(i.id))
    .sort((a, b) => ORDER[a.severity] - ORDER[b.severity])
    .slice(0, 3);
  const notes = real.length ? real : [CALM];
  const [front, setFront] = useState(0);
  const step = (d: number) => setFront((f) => (f + d + notes.length) % notes.length);

  return (
    <Card title="Copilot notes" aside={real.length ? `${real.length} of ${data.length}` : undefined}>
      <div className="ft-deck">
        {notes.map((n, i) => {
          const pos = (i - front + notes.length) % notes.length; // 0 = front
          const isFront = pos === 0;
          return (
            <div key={n.id} className="ft-note-slot" style={{ zIndex: notes.length - pos, ['--a' as string]: `${angle(n.id)}deg`, ['--i' as string]: pos }} aria-hidden={!isFront || undefined}>
            <motion.article
              className={`ft-note is-${n.severity}`}
              drag={isPhone && isFront && notes.length > 1 ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.7}
              onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 70) step(info.offset.x < 0 ? 1 : -1); }}
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', bounce: 0.2, duration: 0.6, delay: pos * 0.06 }}
            >
              <h3 className="ft-note-title"><Headline text={maskMoney(n.title, masked)} animate={!reduce && isFront} /></h3>
              <p className="ft-note-body">{maskMoney(n.body, masked)}</p>
            </motion.article>
            </div>
          );
        })}
      </div>
      {notes.length > 1 && (
        <div className="ft-deck-nav">
          <button className="ft-iconbtn" onClick={() => step(-1)} aria-label="Previous note"><ChevronLeft size={16} /></button>
          <span aria-live="polite">{front + 1} / {notes.length}</span>
          <button className="ft-iconbtn" onClick={() => step(1)} aria-label="Next note"><ChevronRight size={16} /></button>
        </div>
      )}
    </Card>
  );
}
