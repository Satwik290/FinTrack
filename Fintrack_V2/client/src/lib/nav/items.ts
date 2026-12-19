export type NavGroup = 'core' | 'explore';
export type IconName =
  | 'LayoutDashboard' | 'ArrowLeftRight' | 'PiggyBank' | 'Sparkles'
  | 'Target' | 'Landmark' | 'Bot' | 'Calculator' | 'Settings';

export interface NavItem {
  href: string;
  label: string;
  desc: string;
  group: NavGroup;
  keywords: string[];
  icon: IconName;
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', desc: 'Your money at a glance', group: 'core', icon: 'LayoutDashboard', keywords: ['home', 'overview', 'summary'] },
  { href: '/transactions', label: 'Transactions', desc: 'Every payment in and out', group: 'core', icon: 'ArrowLeftRight', keywords: ['spend', 'payments', 'expenses', 'income'] },
  { href: '/budget', label: 'Budget', desc: 'Limits for each category', group: 'core', icon: 'PiggyBank', keywords: ['spend', 'limits', 'categories'] },
  { href: '/wealth', label: 'Wealth', desc: 'What you own and owe', group: 'core', icon: 'Landmark', keywords: ['net worth', 'assets', 'stocks', 'funds', 'debt'] },
  { href: '/goals', label: 'Goals', desc: 'Savings targets and progress', group: 'core', icon: 'Target', keywords: ['save', 'target', 'savings'] },
  { href: '/insights', label: 'Insights', desc: 'Patterns in your spending', group: 'explore', icon: 'Sparkles', keywords: ['trends', 'analysis', 'report'] },
  { href: '/copilot', label: 'Copilot', desc: 'Ask questions about your money', group: 'explore', icon: 'Bot', keywords: ['ai', 'assistant', 'chat', 'ask'] },
  { href: '/tools', label: 'Calculators', desc: 'Loans, SIP, retirement and more', group: 'explore', icon: 'Calculator', keywords: ['emi', 'sip', 'loan', 'mortgage', 'retirement', 'tools'] },
];

export const SETTINGS_ITEM: NavItem = {
  href: '/settings', label: 'Settings', desc: 'Account, theme and profile', group: 'explore', icon: 'Settings',
  keywords: ['account', 'theme', 'profile'],
};

/** Pages that live in the phone More sheet, in display order. */
export const MORE_HREFS = ['/transactions', '/budget', '/wealth', '/goals', '/insights', '/tools'] as const;

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(href + '/');
}

export interface PaletteEntry {
  id: string;
  label: string;
  hint: string;
  href: string;
  kind: 'page' | 'search';
}

const MAX_QUERY = 80;

export function paymentsSearchHref(q: string): string {
  return '/transactions?q=' + encodeURIComponent(q.trim());
}

export function paletteEntries(query: string): PaletteEntry[] {
  const q = query.trim().slice(0, MAX_QUERY).trim();
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  const pages = [...NAV_ITEMS, SETTINGS_ITEM]
    .filter((n) => tokens.every((t) => [n.label, ...n.keywords].some((s) => s.toLowerCase().includes(t))))
    .map<PaletteEntry>((n) => ({ id: n.href, label: n.label, hint: n.desc, href: n.href, kind: 'page' }));
  if (!q) return pages;
  return [...pages, { id: 'search', label: `Search payments for "${q}"`, hint: 'Press Enter to search', href: paymentsSearchHref(q), kind: 'search' }];
}
