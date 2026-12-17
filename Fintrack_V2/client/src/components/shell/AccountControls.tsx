'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Moon, Sun, Bell, Settings, LogOut } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useAuth } from '@/hooks/useAuth';

/** Theme toggle, bell and avatar menu — shared by the desktop nav and the phone header. */
export function AccountControls({ showBell = true }: { showBell?: boolean }) {
  const isDark = useAppStore((s) => s.isDarkMode);
  const toggleDark = useAppStore((s) => s.toggleDarkMode);
  const user = useAppStore((s) => s.user);
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const initials = user?.email?.slice(0, 2).toUpperCase() ?? 'FT';

  return (
    <div className="ft-account">
      <button className="ft-iconbtn" onClick={toggleDark} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
        {isDark ? <Sun size={16} /> : <Moon size={16} />}
      </button>
      {showBell && (
        <button className="ft-iconbtn ft-bell" aria-label="Notifications">
          <Bell size={16} />
        </button>
      )}
      <div className="ft-avatar-wrap">
        <button className="ft-avatar" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} aria-label="Account menu">
          {initials}
        </button>
        {open && (
          <div className="ft-menu" role="menu" onMouseLeave={() => setOpen(false)}>
            <Link href="/settings" role="menuitem" onClick={() => setOpen(false)}>
              <Settings size={15} /> Settings
            </Link>
            <button role="menuitem" onClick={() => { setOpen(false); logout(); }}>
              <LogOut size={15} /> Logout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
