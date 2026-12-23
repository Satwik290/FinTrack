'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Moon, Sun, Bell, Settings, LogOut } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useAuth } from '@/hooks/useAuth';
import { dayPart } from '@/lib/dashboard/sky';

const PART_LABEL = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' } as const;

/** Theme toggle, bell and avatar menu — shared by the desktop nav and the phone header. */
export function AccountControls({ showBell = true }: { showBell?: boolean }) {
  const isDark = useAppStore((s) => s.isDarkMode);
  const toggleDark = useAppStore((s) => s.toggleDarkMode);
  const user = useAppStore((s) => s.user);
  const { logout } = useAuth();
  const [open, setOpen] = useState<'menu' | 'bell' | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(null); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [open]);
  const initials = user?.email?.slice(0, 2).toUpperCase() ?? 'FT';

  return (
    <div className="ft-account" ref={root}>
      <button className="ft-iconbtn" onClick={toggleDark} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} title={`Switch to ${isDark ? 'light' : 'dark'} mode. The dashboard palette follows the time of day (${PART_LABEL[dayPart(new Date().getHours())]} now).`}>
        {isDark ? <Sun size={16} /> : <Moon size={16} />}
      </button>
      {showBell && (
        <div className="ft-avatar-wrap ft-bell">
          <button className="ft-iconbtn" aria-label="Notifications" aria-haspopup="dialog" aria-expanded={open === 'bell'} onClick={() => setOpen((o) => (o === 'bell' ? null : 'bell'))}>
            <Bell size={16} />
          </button>
          {open === 'bell' && (
            <div className="ft-menu" role="dialog" aria-label="Notifications" style={{ minWidth: 220, padding: 14, fontSize: 14 }}>
              No notifications yet.
            </div>
          )}
        </div>
      )}
      <div className="ft-avatar-wrap">
        <button className="ft-avatar" aria-haspopup="menu" aria-expanded={open === 'menu'} onClick={() => setOpen((o) => (o === 'menu' ? null : 'menu'))} aria-label="Account menu">
          {initials}
        </button>
        {open === 'menu' && (
          <div className="ft-menu" role="menu">
            <Link href="/settings" role="menuitem" onClick={() => setOpen(null)}>
              <Settings size={15} /> Settings
            </Link>
            <button role="menuitem" onClick={() => { setOpen(null); logout(); }}>
              <LogOut size={15} /> Logout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
