import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  validPageCount, defaultPageCount, recommendPageCount, pageOrientation, planPages, PAGE_GUIDANCE,
} from '../src/pageplanning.mjs';

test('validPageCount accepts 1-9 only', (t) => {
  assert.strictEqual(validPageCount(1), true);
  assert.strictEqual(validPageCount(9), true);
  assert.strictEqual(validPageCount(0), false);
  assert.strictEqual(validPageCount(10), false);
  assert.strictEqual(validPageCount(2.5), false);
});

test('defaultPageCount is within range', (t) => {
  assert.strictEqual(validPageCount(defaultPageCount()), true);
});

test('pageOrientation: 1 is portrait, others landscape', (t) => {
  assert.strictEqual(pageOrientation(1), 'portrait');
  assert.strictEqual(pageOrientation(6), 'landscape');
});

test('recommendPageCount returns 1-9', (t) => {
  const n = recommendPageCount({ fileCount: 5, monorepo: false, languages: ['JavaScript'], frameworks: ['Express'] }, []);
  assert.ok(validPageCount(n));
});

test('planPages creates distinct pages each with a purpose', (t) => {
  const out = planPages({ pageCount: 4, audience: 'clients', narrative: { modules: [] }, classifiers: [], idea: {} });
  assert.strictEqual(out.pageCount, 4);
  assert.strictEqual(out.pages.length, 4);
  for (const page of out.pages) {
    assert.ok(page.purpose);
    assert.ok(page.headline);
    assert.ok(Array.isArray(page.modules));
    assert.ok(page.page >= 1 && page.page <= 4);
  }
  // each page has a distinct headline
  const headlines = out.pages.map((p) => p.headline);
  assert.strictEqual(new Set(headlines).size, headlines.length);
});

test('planPages orientation follows page count', (t) => {
  const out1 = planPages({ pageCount: 1, audience: 'general', narrative: { modules: [] }, classifiers: [], idea: {} });
  assert.strictEqual(out1.orientation, 'portrait');
  const out6 = planPages({ pageCount: 6, audience: 'general', narrative: { modules: [] }, classifiers: [], idea: {} });
  assert.strictEqual(out6.orientation, 'landscape');
});

test('PAGE_GUIDANCE covers 1-9', (t) => {
  for (let i = 1; i <= 9; i++) assert.ok(PAGE_GUIDANCE[i]);
});
