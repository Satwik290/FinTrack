'use client';
import Link from 'next/link';
import { MORE_TILES, SETTINGS } from './nav';
import { PanelSheet } from './PanelSheet';

export function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <PanelSheet open={open} onClose={onClose} label="More">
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
    </PanelSheet>
  );
}
