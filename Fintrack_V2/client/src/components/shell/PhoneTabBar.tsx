'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { MoreHorizontal, Plus } from 'lucide-react';
import { PHONE_TABS, MORE_TILES, SETTINGS } from './nav';
import { MoreSheet } from './MoreSheet';
import { usePhoneCondense } from './useScrollShrink';
import { isActive } from '@/lib/nav/items';

const SPRING = { type: 'spring', bounce: 0.18, duration: 0.45 } as const;

export function PhoneTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [more, setMore] = useState(false);
  const condensed = usePhoneCondense(more);
  const moreActive = [...MORE_TILES, SETTINGS].some((m) => isActive(pathname, m.href));

  const addPayment = () => {
    // On Transactions the page opens its own sheet, so filters and search text survive; elsewhere go there with ?add=1.
    if (pathname.startsWith('/transactions')) window.dispatchEvent(new Event('ft:add-payment'));
    else router.push('/transactions?add=1');
  };

  const tab = ({ href, icon: Icon, label }: (typeof PHONE_TABS)[number]) => {
    const active = isActive(pathname, href);
    return (
      <Link key={href} href={href} className={`ft-tab${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
        {active && <motion.span layoutId="ft-tab-pill" className="ft-tab-pill" transition={SPRING} />}
        <Icon size={19} aria-hidden />
        <span className="ft-tab-label">{label}</span>
      </Link>
    );
  };

  return (
    <>
      <nav className="ft-tabbar" aria-label="Main" data-condensed={condensed}>
        {PHONE_TABS.slice(0, 2).map(tab) /* 2 tabs | Add | 1 tab + More: balanced */}
        <button type="button" className="ft-tab-add" onClick={addPayment} aria-label="Add a payment">
          <Plus size={22} aria-hidden />
        </button>
        {PHONE_TABS.slice(2).map(tab)}
        <button type="button" className={`ft-tab${moreActive ? ' is-active' : ''}`} onClick={() => setMore(true)} aria-haspopup="dialog">
          {moreActive && <motion.span layoutId="ft-tab-pill" className="ft-tab-pill" transition={SPRING} />}
          <MoreHorizontal size={19} aria-hidden />
          <span className="ft-tab-label">More</span>
        </button>
      </nav>
      <MoreSheet open={more} onClose={() => setMore(false)} />
    </>
  );
}
