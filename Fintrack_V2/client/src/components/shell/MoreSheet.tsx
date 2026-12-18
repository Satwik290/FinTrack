'use client';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { LogOut } from 'lucide-react';
import { MORE_TILES, SETTINGS } from './nav';
import { useAuth } from '@/hooks/useAuth';
import { useScrollLock } from '@/components/ui/useScrollLock';

export function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { logout } = useAuth();
  useScrollLock(open);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="ft-sheet-scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div
            className="ft-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="More"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', bounce: 0.12, duration: 0.45 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => { if (info.offset.y > 80) onClose(); }}
          >
            <div className="ft-sheet-grip" aria-hidden />
            <div className="ft-sheet-tiles">
              {MORE_TILES.map(({ href, icon: Icon, label, desc }) => (
                <Link key={href} href={href} className="ft-sheet-tile" onClick={onClose}>
                  <span className="ft-sheet-tile-icon"><Icon size={19} aria-hidden /></span>
                  <span className="ft-sheet-tile-label">{label}</span>
                  <span className="ft-sheet-tile-desc">{desc}</span>
                </Link>
              ))}
            </div>
            <Link href={SETTINGS.href} className="ft-sheet-item" onClick={onClose}>
              <SETTINGS.icon size={19} aria-hidden /> {SETTINGS.label}
            </Link>
            <button className="ft-sheet-item is-danger" onClick={() => { onClose(); logout(); }}>
              <LogOut size={19} /> Logout
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
