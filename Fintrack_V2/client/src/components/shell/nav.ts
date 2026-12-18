import {
  LayoutDashboard, ArrowLeftRight, PiggyBank, Sparkles, Target, Landmark, Bot, Calculator, Settings,
  type LucideIcon,
} from 'lucide-react';
import { NAV_ITEMS, SETTINGS_ITEM, PHONE_TAB_HREFS, type IconName, type NavItem } from '@/lib/nav/items';

export const ICONS: Record<IconName, LucideIcon> = {
  LayoutDashboard, ArrowLeftRight, PiggyBank, Sparkles, Target, Landmark, Bot, Calculator, Settings,
};

export type ShellItem = Omit<NavItem, 'icon'> & { icon: LucideIcon };
const withIcon = (n: NavItem): ShellItem => ({ ...n, icon: ICONS[n.icon] });
const byHref = (href: string) => NAV_ITEMS.find((n) => n.href === href)!;

export const CORE_ITEMS = NAV_ITEMS.filter((n) => n.group === 'core').map(withIcon);
export const EXPLORE_ITEMS = NAV_ITEMS.filter((n) => n.group === 'explore').map(withIcon);
export const SETTINGS = withIcon(SETTINGS_ITEM);

export const PHONE_TABS = PHONE_TAB_HREFS.map((h) => {
  const item = withIcon(byHref(h));
  return h === '/dashboard' ? { ...item, label: 'Home' } : item;
});
export const MORE_TILES = ['/goals', '/insights', '/copilot', '/tools'].map((h) => withIcon(byHref(h)));

// Temporary aliases for the phone bar and sheet; removed when they move to PHONE_TABS / MORE_TILES.
export const NAV = [...CORE_ITEMS, ...EXPLORE_ITEMS];
export const MORE_ITEMS = MORE_TILES;
