/** Plain-string formatters. Never emit NaN or Infinity. */
export const fmt = (n: number): string =>
  Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '0';

export const pct = (n: number): string =>
  Number.isFinite(n) ? `${Math.round(n * 100)}%` : '0%';

export const months = (n: number): string =>
  Number.isFinite(n) ? (Math.round(n * 10) / 10).toString() : '0';
