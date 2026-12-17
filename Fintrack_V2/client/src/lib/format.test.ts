import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatMoney, formatPct } from './format.ts';

test('formatMoney defaults to INR en-IN with no decimals', () => {
  assert.equal(formatMoney(430000), '₹4,30,000');
});

test('formatMoney compact uses lakh and crore', () => {
  assert.equal(formatMoney(430000, { compact: true }), '₹4.3L');
  assert.equal(formatMoney(123456789, { compact: true }), '₹12.3Cr');
});

test('formatMoney negative and masked', () => {
  assert.equal(formatMoney(-150000), '-₹1,50,000');
  assert.equal(formatMoney(430000, { masked: true }), '••••');
});

test('formatMoney other currency and locale', () => {
  assert.equal(formatMoney(430000, { currency: 'USD', locale: 'en-US', compact: true }), '$430K');
});

test('formatPct one decimal, optional sign', () => {
  assert.equal(formatPct(12), '12.0%');
  assert.equal(formatPct(12, true), '+12.0%');
  assert.equal(formatPct(-3.25, true), '-3.3%');
});

test('currencySymbol comes from the formatter, not a hard-coded ₹', async () => {
  const { currencySymbol } = await import('./format.ts');
  assert.equal(currencySymbol(), '₹');
  assert.equal(currencySymbol({ currency: 'USD', locale: 'en-US' }), '$');
  assert.equal(currencySymbol({ currency: 'EUR', locale: 'de-DE' }), '€');
});

test('needsCompact goes by formatted width, not by crore', async () => {
  const { needsCompact } = await import('./format.ts');
  assert.equal(needsCompact(2500000), false); // ₹25,00,000
  assert.equal(needsCompact(123456789), true); // ₹12,34,56,789
  assert.equal(needsCompact(12345678, { currency: 'USD', locale: 'en-US' }), false); // $12,345,678
  assert.equal(needsCompact(123456789, { currency: 'USD', locale: 'en-US' }), true); // $123,456,789
});
