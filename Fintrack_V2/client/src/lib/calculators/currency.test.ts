import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRENCIES, defaultCurrency } from './currency.ts';

test('defaultCurrency maps locale region', () => {
  const cases: [string | undefined, string][] = [
    ['en-GB', 'GBP'], ['en-IN', 'INR'], ['de-DE', 'EUR'], ['fr-FR', 'EUR'], ['en-AE', 'AED'],
    ['en-SG', 'SGD'], ['en-AU', 'AUD'], ['en-CA', 'CAD'], ['en-US', 'USD'], ['fi-FI', 'EUR'],
    [undefined, 'USD'], ['xx-YY', 'USD'], ['', 'USD'], ['en', 'USD'], ['garbage!!', 'USD'],
  ];
  for (const [loc, want] of cases) assert.equal(defaultCurrency(loc), want, String(loc));
});

test('every default is a listed currency', () => {
  for (const l of ['en-GB', 'de-DE', 'ja-JP', undefined]) assert.ok((CURRENCIES as readonly string[]).includes(defaultCurrency(l)));
});
