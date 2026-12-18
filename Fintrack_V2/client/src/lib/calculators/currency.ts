export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'AED', 'SGD', 'AUD', 'CAD'] as const;

const BY_REGION: Record<string, string> = {
  GB: 'GBP', IN: 'INR', AE: 'AED', SG: 'SGD', AU: 'AUD', CA: 'CAD', US: 'USD',
  DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NL: 'EUR', IE: 'EUR', AT: 'EUR', BE: 'EUR', PT: 'EUR', FI: 'EUR', GR: 'EUR',
};

/** Currency for a browser locale such as "en-GB"; falls back to USD. */
export function defaultCurrency(browserLocale: string | undefined): string {
  const m = /^[a-z]{2,3}[-_]([a-z]{2})$/i.exec(browserLocale ?? '');
  return (m && BY_REGION[m[1].toUpperCase()]) || 'USD';
}
