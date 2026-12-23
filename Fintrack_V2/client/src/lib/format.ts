export interface MoneyOpts {
  currency?: string;
  locale?: string;
  compact?: boolean;
  /** Decimals in compact form; 1 unless set. */
  digits?: number;
  masked?: boolean;
}

// The one place the default currency lives; make it a user setting later.
export const DEFAULT_CURRENCY = 'INR';
const DEFAULT_LOCALE = 'en-IN';

export function formatMoney(amount: number, opts: MoneyOpts = {}): string {
  if (opts.masked) return '••••';
  return new Intl.NumberFormat(opts.locale ?? DEFAULT_LOCALE, {
    style: 'currency',
    currency: opts.currency ?? DEFAULT_CURRENCY,
    ...(opts.compact
      ? { notation: 'compact', maximumFractionDigits: opts.digits ?? 1 }
      : { maximumFractionDigits: 0 }),
  }).format(amount);
}

export function formatPct(pct: number, signed = false): string {
  return `${signed && pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
}

/** The currency's own symbol, so components never hard-code one. */
export function currencySymbol(opts: Pick<MoneyOpts, 'currency' | 'locale'> = {}): string {
  return new Intl.NumberFormat(opts.locale ?? DEFAULT_LOCALE, { style: 'currency', currency: opts.currency ?? DEFAULT_CURRENCY })
    .formatToParts(0).find((p) => p.type === 'currency')?.value ?? '';
}

/** True when the full figure is too wide for a phone hero (over 11 characters), in any currency. */
export function needsCompact(amount: number, opts: Pick<MoneyOpts, 'currency' | 'locale'> = {}): boolean {
  return formatMoney(amount, opts).length > 11;
}

/** Hides money written inside a sentence, such as Copilot notes. */
export function maskMoney(text: string, masked: boolean): string {
  return masked ? text.replace(/[-−]?(?:₹|\$|€|£|\bRs\.?|\bINR)\s?\d[\d,.]*(?:\s?(?:lakh|crore|Cr|L|K)\b)?/gi, '••••') : text;
}
