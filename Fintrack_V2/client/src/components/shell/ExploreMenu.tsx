'use client';
import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { EXPLORE_ITEMS } from './nav';
import { isActive } from '@/lib/nav/items';

/** Insights, Copilot and Calculators. When one of them is the current page the trigger takes its name and the active pill. */
export function ExploreMenu({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLAnchorElement | null)[]>([]);
  const menuId = useId();
  const current = EXPLORE_ITEMS.find((i) => isActive(pathname, i.href));

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  useEffect(() => { if (open) items.current[0]?.focus(); }, [open]);

  const focusAt = (i: number) => items.current[(i + EXPLORE_ITEMS.length) % EXPLORE_ITEMS.length]?.focus();
  const onMenuKey = (e: React.KeyboardEvent) => {
    const i = items.current.findIndex((el) => el === document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); focusAt(i + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focusAt(i - 1); }
    else if (e.key === 'Home') { e.preventDefault(); focusAt(0); }
    else if (e.key === 'End') { e.preventDefault(); focusAt(EXPLORE_ITEMS.length - 1); }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); trigger.current?.focus(); }
    else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div className="ft-explore" ref={wrap}>
      <button
        ref={trigger}
        type="button"
        className={`ft-seg-item ft-explore-btn${current ? ' is-active' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-current={current ? 'page' : undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' && !open) { e.preventDefault(); setOpen(true); } }}
      >
        {current && <motion.span layoutId="ft-nav-pill" className="ft-seg-pill" transition={{ type: 'spring', bounce: 0.18, duration: 0.45 }} />}
        <span className="ft-seg-label">{current ? current.label : 'Explore'}</span>
        <ChevronDown size={14} className="ft-seg-label ft-explore-chev" aria-hidden data-open={open} />
      </button>
      {open && (
        <div className="ft-explore-menu" id={menuId} role="menu" aria-label="Explore" onKeyDown={onMenuKey}>
          {EXPLORE_ITEMS.map(({ href, icon: Icon, label, desc }, i) => (
            <Link
              key={href}
              href={href}
              role="menuitem"
              tabIndex={-1}
              ref={(el) => { items.current[i] = el; }}
              className={`ft-explore-item${isActive(pathname, href) ? ' is-current' : ''}`}
              onClick={() => setOpen(false)}
            >
              <span className="ft-explore-icon"><Icon size={17} aria-hidden /></span>
              <span className="ft-explore-text">
                <span className="ft-explore-label">{label}</span>
                <span className="ft-explore-desc">{desc}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
