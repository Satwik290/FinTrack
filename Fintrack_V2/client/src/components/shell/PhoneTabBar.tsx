'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MoreHorizontal } from 'lucide-react';
import { PHONE_TABS, MORE_ITEMS } from './nav';
import { MoreSheet } from './MoreSheet';

export function PhoneTabBar() {
  const pathname = usePathname();
  const [more, setMore] = useState(false);
  const moreActive = MORE_ITEMS.some((m) => pathname.startsWith(m.href)) || pathname.startsWith('/settings');

  return (
    <>
      <nav className="ft-tabbar" aria-label="Main">
        {PHONE_TABS.map(({ href, icon: Icon, label }) => {
          const active = pathname.startsWith(href);
          return (
            <Link key={href} href={href} className={`ft-tab${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
              <Icon size={19} />
              <span>{label}</span>
            </Link>
          );
        })}
        <button className={`ft-tab${moreActive ? ' is-active' : ''}`} onClick={() => setMore(true)} aria-haspopup="dialog">
          <MoreHorizontal size={19} />
          <span>More</span>
        </button>
      </nav>
      <MoreSheet open={more} onClose={() => setMore(false)} />
    </>
  );
}
