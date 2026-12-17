'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { NAV } from './nav';
import { Logo } from './Logo';
import { AccountControls } from './AccountControls';
import { dayPart } from '@/lib/dashboard/sky';

const PART_LABEL = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' } as const;

export function TopNav() {
  const pathname = usePathname();
  const part = dayPart(new Date().getHours());

  return (
    <header className="ft-topnav">
      <Logo />
      <nav className="ft-seg" aria-label="Main">
        {NAV.map(({ href, label }) => {
          const active = pathname.startsWith(href);
          return (
            <Link key={href} href={href} className={`ft-seg-item${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
              {active && <motion.span layoutId="ft-nav-pill" className="ft-seg-pill" transition={{ type: 'spring', bounce: 0.18, duration: 0.45 }} />}
              <span className="ft-seg-label">{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="ft-topnav-right">
        <span className="ft-chip" title="The dashboard palette follows the time of day">{PART_LABEL[part]} palette</span>
        <input type="search" placeholder="Search…" className="ft-search" aria-label="Search transactions and budgets" />
        <AccountControls />
      </div>
    </header>
  );
}
