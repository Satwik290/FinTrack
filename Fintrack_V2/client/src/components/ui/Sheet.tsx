'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { motion, useDragControls } from 'framer-motion';
import { X } from 'lucide-react';
import { useScrollLock } from './useScrollLock';

/** Side sheet (bottom sheet on phones). Mount it only while open, so its form starts fresh.
 *  Locks page scroll, rises above the on-screen keyboard (--kb) and drags down to close on phones. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  useScrollLock();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const sync = () => panel.current?.style.setProperty('--kb', `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`);
    sync();
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    return () => { vv.removeEventListener('resize', sync); vv.removeEventListener('scroll', sync); };
  }, []);

  const startDrag = (e: React.PointerEvent) => {
    if (window.matchMedia('(max-width: 767px)').matches) drag.start(e);
  };

  return (
    <>
      <motion.div className="ft-sheet-scrim" onClick={onClose} aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} />
      <motion.div
        ref={panel}
        className="ft-tx-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        initial={{ opacity: 0, y: 48 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', bounce: 0.14, duration: 0.45 }}
        drag="y"
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => { if (info.offset.y > 80) onClose(); }}
      >
        <div onPointerDown={startDrag} style={{ touchAction: 'none' }}>
          <div className="ft-sheet-grip ft-tx-grip" />
          <div className="ft-tx-sheet-head">
            <h2 id={id}>{title}</h2>
            <button className="ft-iconbtn" onClick={onClose} aria-label="Close"><X size={16} /></button>
          </div>
        </div>
        {children}
      </motion.div>
    </>
  );
}
