import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { recommendAudiences, audienceProfile, isValidAudience, AUDIENCES } from '../src/audience.mjs';

test('recommendAudiences includes broadly applicable audiences', (t) => {
  const discovery = { hints: ['tests'], frameworks: [], languages: ['JavaScript'] };
  const classifiers = [];
  const aud = recommendAudiences(discovery, classifiers);
  assert.ok(aud.includes('technical-evaluators'));
  assert.ok(aud.includes('investors'));
  assert.ok(aud.includes('competition-judges'));
  assert.ok(aud.includes('general'));
});

test('audienceProfile has required keys', (t) => {
  const p = audienceProfile('investors');
  assert.ok(Array.isArray(p.priority));
  assert.ok(typeof p.terminology === 'string');
  assert.ok(typeof p.closing === 'string');
});

test('audienceProfile throws on unknown audience', (t) => {
  assert.throws(() => audienceProfile('not-audience'));
});

test('isValidAudience accepts known and custom audiences', (t) => {
  assert.strictEqual(isValidAudience('investors'), true);
  assert.strictEqual(isValidAudience('custom:internal'), true);
  assert.strictEqual(isValidAudience('nope'), false);
});

test('AUDIENCES lists the standard set', (t) => {
  assert.ok(AUDIENCES.includes('investors'));
  assert.ok(AUDIENCES.includes('technical-evaluators'));
  assert.ok(AUDIENCES.length >= 6);
});
