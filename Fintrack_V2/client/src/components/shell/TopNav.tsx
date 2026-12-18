'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { CORE_ITEMS } from './nav';
import { Logo } from './Logo';
import { AccountControls } from './AccountControls';
import { ExploreMenu } from './ExploreMenu';
import { useDesktopShrink } from './useScrollShrink';
import { usePlatformHint } from './usePlatformHint';
import { usePaletteStore } from '@/store/usePaletteStore';
import { isActive } from '@/lib/nav/items';

export function TopNav() {
  const pathname = usePathname();
  const shrunk = useDesktopShrink();
  const hint = usePlatformHint();
  const openPalette = usePaletteStore((s) => s.openPalette);

  return (
    <header className="ft-topnav" data-shrunk={shrunk}>
      <div className="ft-topnav-bar">
        <Logo />
        <nav className="ft-seg" aria-label="Main">
          {CORE_ITEMS.map(({ href, label }) => {
            const active = isActive(pathname, href);
            return (
              <Link key={href} href={href} className={`ft-seg-item${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
                {active && <motion.span layoutId="ft-nav-pill" className="ft-seg-pill" transition={{ type: 'spring', bounce: 0.18, duration: 0.45 }} />}
                <span className="ft-seg-label">{label}</span>
              </Link>
            );
          })}
          <ExploreMenu pathname={pathname} />
        </nav>
        <div className="ft-topnav-right">
          <button type="button" className="ft-searchbtn" onClick={openPalette} aria-label="Search payments or jump to a page" aria-keyshortcuts="Control+K Meta+K">
            <Search size={16} aria-hidden />
            <span className="ft-searchbtn-text">Search</span>
            <kbd className="ft-kbd ft-searchbtn-kbd">{hint}</kbd>
          </button>
          <AccountControls />
        </div>
      </div>
    </header>
  );
}
