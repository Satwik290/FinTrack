// Budgets used to offer names that payments never use. Old rows keep their names, so match through this.
const ALIASES: Record<string, string> = { Healthcare: 'Health', Utilities: 'Bills' };

export const canonicalCategory = (name: string) => ALIASES[name] ?? name;
