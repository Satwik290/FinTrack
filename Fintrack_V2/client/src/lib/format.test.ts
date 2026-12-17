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
