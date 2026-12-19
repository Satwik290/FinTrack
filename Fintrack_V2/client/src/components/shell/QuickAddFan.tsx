'use client';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeftRight, PiggyBank, Landmark, TrendingUp, Layers, Repeat, Wallet, Home, ShieldCheck, type LucideIcon } from 'lucide-react';
import { fanPositions } from '@/lib/nav/fan';
import { useQuickAddStore, type QuickKind } from '@/store/useQuickAddStore';

type Action = { id: string; label: string; icon: LucideIcon; kind?: QuickKind };
const MAIN: Action[] = [
  { id: 'payment', label: 'Payment', icon: ArrowLeftRight, kind: 'payment' },
  { id: 'wealth', label: 'Wealth', icon: Landmark },
  { id: 'budget', label: 'Budget', icon: PiggyBank, kind: 'budget' },
];
const WEALTH: Action[] = [
  { id: 'stock', label: 'Stock', icon: TrendingUp, kind: 'stock' },
  { id: 'fund', label: 'Fund', icon: Layers, kind: 'fund' },
  { id: 'sip', label: 'SIP', icon: Repeat, kind: 'sip' },
  { id: 'asset', label: 'Asset', icon: Wallet, kind: 'asset' },
  { id: 'loan', label: 'Loan', icon: Home, kind: 'loan' },
  { id: 'policy', label: 'Policy', icon: ShieldCheck, kind: 'policy' },
];
const LIFT = 34; // keeps the outer buttons clear of the dock row

/** Dimmed, blurred backdrop behind the fan. Rendered outside the dock: its backdrop-filter would trap a fixed child. */
export function QuickAddScrim() {
  const fanOpen = useQuickAddStore((s) => s.fanOpen);
  const setFan = useQuickAddStore((s) => s.setFan);
  return (
    <AnimatePresence>
      {fanOpen && (
        <motion.div className="ft-fan-scrim" onClick={() => setFan(false)} aria-hidden
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      )}
    </AnimatePresence>
  );
}

/** The buttons that spring out of the + button. Positioned from the + centre; mounted inside its wrapper. */
export function QuickAddFan() {
  const fanOpen = useQuickAddStore((s) => s.fanOpen);
  const setFan = useQuickAddStore((s) => s.setFan);
  const open = useQuickAddStore((s) => s.open);
  const [ring, setRing] = useState<'main' | 'wealth'>('main');

  useEffect(() => {
    if (!fanOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (ring === 'wealth') setRing('main');
      else setFan(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fanOpen, ring, setFan]);

  useEffect(() => {
    if (!fanOpen) return;
    const f = requestAnimationFrame(() => document.querySelector<HTMLElement>('.ft-fan-btn')?.focus());
    return () => cancelAnimationFrame(f);
  }, [fanOpen, ring]);

  const items = ring === 'main' ? MAIN : WEALTH;
  const half = typeof window === 'undefined' ? 126 : Math.min(window.innerWidth / 2 - 34, 150);
  const pos = fanPositions(items.length, ring === 'main' ? 96 : 118, half);

  const pick = (a: Action) => {
    navigator.vibrate?.(8);
    if (a.kind) { setRing('main'); open(a.kind); }
    else setRing('wealth');
  };

  return (
    <AnimatePresence onExitComplete={() => setRing('main')}>
      {fanOpen && (
        <>
          <div className="ft-fan" role="group" aria-label={ring === 'main' ? 'Quick add' : 'Add to wealth'}>
            <AnimatePresence mode="popLayout" propagate>
              {items.map((a, i) => (
                <motion.button
                  key={`${ring}-${a.id}`}
                  type="button"
                  className="ft-fan-btn"
                  onClick={() => pick(a)}
                  initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                  animate={{ x: pos[i].x, y: pos[i].y - LIFT, scale: 1, opacity: 1 }}
                  exit={{ x: 0, y: 0, scale: 0.3, opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24, delay: i * 0.04 }}
                >
                  <span className="ft-fan-disc"><a.icon size={20} aria-hidden /></span>
                  <span className="ft-fan-label">{a.label}</span>
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
