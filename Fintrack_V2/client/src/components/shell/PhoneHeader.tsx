'use client';
import { Search } from 'lucide-react';
import { Logo } from './Logo';
import { AccountControls } from './AccountControls';
import { useDesktopShrink } from './useScrollShrink';
import { usePaletteStore } from '@/store/usePaletteStore';

/** Phone top bar: logo, search (opens the palette), theme and account. Gets a hairline once the page scrolls. */
export function PhoneHeader() {
  const scrolled = useDesktopShrink();
  const openPalette = usePaletteStore((s) => s.openPalette);
  return (
    <header className="ft-phonebar" data-scrolled={scrolled}>
      <Logo />
      <div className="ft-phonebar-right">
        <button type="button" className="ft-iconbtn" onClick={openPalette} aria-label="Search payments or jump to a page">
          <Search size={16} aria-hidden />
        </button>
        <AccountControls showBell={false} />
      </div>
    </header>
  );
}
