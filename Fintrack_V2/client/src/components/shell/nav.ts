import {
  LayoutDashboard, ArrowLeftRight, PiggyBank, Sparkles, Target, Landmark, Bot, Calculator, Settings,
  type LucideIcon,
} from 'lucide-react';
import { NAV_ITEMS, SETTINGS_ITEM, MORE_HREFS, type IconName, type NavItem } from '@/lib/nav/items';

export const ICONS: Record<IconName, LucideIcon> = {
  LayoutDashboard, ArrowLeftRight, PiggyBank, Sparkles, Target, Landmark, Bot, Calculator, Settings,
};

export type ShellItem = Omit<NavItem, 'icon'> & { icon: LucideIcon };
const withIcon = (n: NavItem): ShellItem => ({ ...n, icon: ICONS[n.icon] });
const byHref = (href: string) => NAV_ITEMS.find((n) => n.href === href)!;

export const CORE_ITEMS = NAV_ITEMS.filter((n) => n.group === 'core').map(withIcon);
export const EXPLORE_ITEMS = NAV_ITEMS.filter((n) => n.group === 'explore').map(withIcon);
export const SETTINGS = withIcon(SETTINGS_ITEM);

export const MORE_TILES = MORE_HREFS.map((h) => withIcon(byHref(h)));
// Temporary until the dock rewrite (Task 5) removes it.
export const PHONE_TABS: ShellItem[] = [];
