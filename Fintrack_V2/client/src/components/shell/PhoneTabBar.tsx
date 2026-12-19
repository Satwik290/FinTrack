'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { LayoutDashboard, Sparkles, Plus, MoreHorizontal } from 'lucide-react';
import { MoreSheet } from './MoreSheet';
import { QuickAddFan, QuickAddScrim } from './QuickAddFan';
import { isActive, MORE_HREFS } from '@/lib/nav/items';
import { useAppStore } from '@/store/useAppStore';
import { useDockStore } from '@/store/useDockStore';
import { useQuickAddStore } from '@/store/useQuickAddStore';

const SPRING = { type: 'spring', bounce: 0.2, duration: 0.5 } as const;
const LONG_PRESS_MS = 450;

function Slot({ on, label, children, ...rest }: { on: boolean; label: string; children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`ft-dock-slot${on ? ' is-active' : ''}`} {...rest}>
      {on && <motion.span layoutId="ft-dock-pill" className="ft-dock-pill" transition={SPRING} />}
      {children}
      <span className="ft-dock-label">{label}</span>
    </button>
  );
}

export function PhoneTabBar() {
  const pathname = usePathname();
  const panel = useDockStore((s) => s.panel);
  const setPanel = useDockStore((s) => s.setPanel);
  const fanOpen = useQuickAddStore((s) => s.fanOpen);
  const setFan = useQuickAddStore((s) => s.setFan);
  const open = useQuickAddStore((s) => s.open);
  const user = useAppStore((s) => s.user);
  const initials = user?.email?.slice(0, 2).toUpperCase() ?? 'FT';
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);
  const plusRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // After the fan closes without opening a form, put focus back on the + button.
  useEffect(() => {
    if (wasOpen.current && !fanOpen && !useQuickAddStore.getState().kind) plusRef.current?.focus();
    wasOpen.current = fanOpen;
  }, [fanOpen]);

  const onMoreRoute = pathname.startsWith('/settings') || MORE_HREFS.some((h) => isActive(pathname, h));
  const active = panel ?? (fanOpen ? null : isActive(pathname, '/dashboard') ? 'home' : onMoreRoute ? 'more' : null);

  const toggle = (p: 'copilot' | 'profile' | 'more') => () => { navigator.vibrate?.(6); setPanel(panel === p ? null : p); };
  const pressStart = () => {
    longPressed.current = false;
    timer.current = setTimeout(() => { longPressed.current = true; navigator.vibrate?.(14); setPanel(null); open('payment'); }, LONG_PRESS_MS);
  };
  const pressEnd = () => { if (timer.current) clearTimeout(timer.current); };
  const onPlus = () => {
    if (longPressed.current) { longPressed.current = false; return; }
    navigator.vibrate?.(8);
    setPanel(null);
    setFan(!fanOpen);
  };

  return (
    <>
      <QuickAddScrim />
      <nav className="ft-dock" aria-label="Main">
        <Link href="/dashboard" className={`ft-dock-slot${active === 'home' ? ' is-active' : ''}`} aria-current={active === 'home' ? 'page' : undefined} onClick={() => setPanel(null)}>
          {active === 'home' && <motion.span layoutId="ft-dock-pill" className="ft-dock-pill" transition={SPRING} />}
          <LayoutDashboard size={20} aria-hidden /><span className="ft-dock-label">Home</span>
        </Link>
        <Slot on={active === 'copilot'} label="Copilot" onClick={toggle('copilot')} aria-haspopup="dialog" aria-expanded={panel === 'copilot'}>
          <Sparkles size={20} aria-hidden />
        </Slot>
        <div className="ft-dock-plus">
          <motion.button
            type="button"
            className="ft-dock-add"
            aria-label="Quick add"
            aria-haspopup="menu"
            aria-expanded={fanOpen}
            onClick={onPlus}
            ref={plusRef}
            onPointerDown={pressStart}
            onPointerUp={pressEnd}
            onPointerLeave={pressEnd}
            onPointerCancel={pressEnd}
            animate={{ rotate: fanOpen ? 135 : 0 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 380, damping: 22 }}
          >
            <Plus size={26} aria-hidden />
          </motion.button>
          <QuickAddFan />
        </div>
        <Slot on={active === 'profile'} label="Profile" onClick={toggle('profile')} aria-haspopup="dialog" aria-expanded={panel === 'profile'}>
          <span className="ft-dock-avatar" aria-hidden>{initials}</span>
        </Slot>
        <Slot on={active === 'more'} label="More" onClick={toggle('more')} aria-haspopup="dialog" aria-expanded={panel === 'more'}>
          <MoreHorizontal size={20} aria-hidden />
        </Slot>
      </nav>
      <MoreSheet open={panel === 'more'} onClose={() => setPanel(null)} />
    </>
  );
}
