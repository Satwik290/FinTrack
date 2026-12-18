import {
  LayoutDashboard, ArrowLeftRight, PiggyBank, Sparkles, Target, Landmark, Bot, Calculator, Settings,
  type LucideIcon,
} from 'lucide-react';
import type { IconName } from '@/lib/nav/items';

export const ICONS: Record<IconName, LucideIcon> = {
  LayoutDashboard, ArrowLeftRight, PiggyBank, Sparkles, Target, Landmark, Bot, Calculator, Settings,
};

export const NAV = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/transactions', icon: ArrowLeftRight, label: 'Transactions' },
  { href: '/budget', icon: PiggyBank, label: 'Budget' },
  { href: '/insights', icon: Sparkles, label: 'Insights' },
  { href: '/goals', icon: Target, label: 'Goals' },
  { href: '/wealth', icon: Landmark, label: 'Wealth' },
  { href: '/copilot', icon: Bot, label: 'Copilot' },
  { href: '/tools', icon: Calculator, label: 'Calculators' },
];

const PHONE = ['/dashboard', '/transactions', '/budget', '/wealth', '/copilot'];
export const PHONE_TABS = NAV.filter((n) => PHONE.includes(n.href)).map((n) =>
  n.href === '/dashboard' ? { ...n, label: 'Home' } : n,
);
export const MORE_ITEMS = NAV.filter((n) => !PHONE.includes(n.href));
