// Run: node --test src/lib/utm.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseUtm } from './utm.js';

test('keeps only the four campaign tags from a landing URL', () => {
  const out = parseUtm('?utm_source=instagram&utm_medium=boost&utm_campaign=games-day&fbclid=abc&utm_content=reel-1');
  assert.deepEqual(out, { utm_source: 'instagram', utm_medium: 'boost', utm_campaign: 'games-day', utm_content: 'reel-1' });
});

test('empty or missing tags give an empty object', () => {
  assert.deepEqual(parseUtm(''), {});
  assert.deepEqual(parseUtm('?utm_source=%20%20'), {});
});
