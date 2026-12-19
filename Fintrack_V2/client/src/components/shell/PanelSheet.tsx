'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import { useScrollLock } from '@/components/ui/useScrollLock';
import { useKeyboardLift } from '@/components/ui/useKeyboardLift';
import { useRestoreFocus } from '@/components/ui/useRestoreFocus';

/** Bottom panel for the dock (More, Profile, Copilot): scrim, spring slide, drag down to close, scroll lock, keyboard lift. */
export function PanelSheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  useScrollLock(open);
  useRestoreFocus(open);
  useKeyboardLift(ref, open);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="ft-sheet-scrim" onClick={onClose} aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div
            ref={ref}
            className="ft-sheet ft-panel"
            role="dialog"
            aria-modal="true"
            aria-label={label}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', bounce: 0.12, duration: 0.45 }}
            drag="y"
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => { if (info.offset.y > 80) onClose(); }}
          >
            <div className="ft-panel-handle" onPointerDown={(e) => drag.start(e)}><div className="ft-sheet-grip" aria-hidden /></div>
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
