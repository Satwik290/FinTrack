import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NAV_ITEMS, SETTINGS_ITEM, MORE_HREFS, isActive, paletteEntries, paymentsSearchHref } from './items.ts';

test('NAV_ITEMS has five core then three explore items with unique hrefs', () => {
  assert.equal(NAV_ITEMS.length, 8);
  assert.deepEqual(NAV_ITEMS.map((n) => n.group), ['core', 'core', 'core', 'core', 'core', 'explore', 'explore', 'explore']);
  assert.equal(new Set(NAV_ITEMS.map((n) => n.href)).size, 8);
  assert.equal(SETTINGS_ITEM.href, '/settings');
  assert.equal(new Set(MORE_HREFS).size, 6);
  assert.ok(MORE_HREFS.every((h) => NAV_ITEMS.some((n) => n.href === h)));
});

test('isActive matches the route and its children but not look-alikes', () => {
  assert.equal(isActive('/tools/loan-emi', '/tools'), true);
  assert.equal(isActive('/budget', '/budget'), true);
  assert.equal(isActive('/budget-x', '/budget'), false);
});

test('empty query lists all nine pages and no search row', () => {
  const e = paletteEntries('');
  assert.equal(e.length, 9);
  assert.ok(e.every((x) => x.kind === 'page'));
  assert.equal(e[8].href, '/settings');
});

test('keyword query puts the matching page first and the search row last', () => {
  const e = paletteEntries('emi');
  assert.equal(e[0].href, '/tools');
  assert.equal(e[e.length - 1].kind, 'search');
});

test('a query that matches no page returns only the encoded payments search', () => {
  const e = paletteEntries('coffee');
  assert.equal(e.length, 1);
  assert.equal(e[0].kind, 'search');
  assert.equal(e[0].href, '/transactions?q=coffee');
});

test('query is trimmed and URL-encoded', () => {
  assert.equal(paymentsSearchHref('  rent & bills '), '/transactions?q=rent%20%26%20bills');
  const e = paletteEntries('  rent & bills ');
  assert.equal(e[e.length - 1].href, '/transactions?q=rent%20%26%20bills');
});

test('multi-word keywords and case-insensitive labels match', () => {
  assert.ok(paletteEntries('net worth').some((x) => x.href === '/wealth'));
  assert.ok(paletteEntries('BUD').some((x) => x.href === '/budget'));
});

test('a very long query is cut to 80 characters', () => {
  const e = paletteEntries('a'.repeat(200));
  const search = e[e.length - 1];
  assert.equal(search.href, '/transactions?q=' + 'a'.repeat(80));
});
