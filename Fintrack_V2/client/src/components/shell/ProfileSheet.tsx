'use client';
import Link from 'next/link';
import { Moon, Sun, Settings, LogOut } from 'lucide-react';
import { PanelSheet } from './PanelSheet';
import { useAppStore } from '@/store/useAppStore';
import { useDockStore } from '@/store/useDockStore';
import { useAuth } from '@/hooks/useAuth';

export function ProfileSheet() {
  const open = useDockStore((s) => s.panel === 'profile');
  const setPanel = useDockStore((s) => s.setPanel);
  const user = useAppStore((s) => s.user);
  const isDark = useAppStore((s) => s.isDarkMode);
  const toggleDark = useAppStore((s) => s.toggleDarkMode);
  const { logout } = useAuth();
  const close = () => setPanel(null);
  const initials = user?.email?.slice(0, 2).toUpperCase() ?? 'FT';

  return (
    <PanelSheet open={open} onClose={close} label="Profile">
      <div className="ft-profile-head">
        <span className="ft-profile-avatar" aria-hidden>{initials}</span>
        <div>
          <div className="ft-profile-name">{user?.name ?? 'Your account'}</div>
          <div className="ft-profile-mail">{user?.email}</div>
        </div>
      </div>
      <button type="button" className="ft-sheet-item" onClick={toggleDark}>
        {isDark ? <Sun size={19} aria-hidden /> : <Moon size={19} aria-hidden />} {isDark ? 'Light mode' : 'Dark mode'}
      </button>
      <Link href="/settings" className="ft-sheet-item" onClick={close}><Settings size={19} aria-hidden /> Settings</Link>
      <button type="button" className="ft-sheet-item is-danger" onClick={() => { close(); logout(); }}>
        <LogOut size={19} aria-hidden /> Logout
      </button>
    </PanelSheet>
  );
}
