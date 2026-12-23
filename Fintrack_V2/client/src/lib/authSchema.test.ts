import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameSchema } from './authSchema.ts';

test('name is trimmed, required, and rejects markup', () => {
  assert.equal(nameSchema.parse('  Ana '), 'Ana');
  assert.equal(nameSchema.safeParse('   ').success, false);
  assert.equal(nameSchema.safeParse('<b>1234</b>').success, false);
  assert.equal(nameSchema.safeParse("O'Brien-Núñez").success, true);
});
