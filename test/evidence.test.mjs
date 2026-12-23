import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createEvidence, CATEGORY, VERIFICATION, stableId, evidenceSummary } from '../src/evidence.mjs';

test('createEvidence builds a well-shaped evidence item', (t) => {
  const e = createEvidence({
    claim: 'README present',
    source: 'README.md',
    category: CATEGORY.DOCUMENTATION,
    verificationStatus: VERIFICATION.SOURCE_INSPECTED,
  });
  assert.ok(e.id.startsWith('ev_'));
  assert.strictEqual(e.claim, 'README present');
  assert.strictEqual(e.source, 'README.md');
  assert.strictEqual(e.category, CATEGORY.DOCUMENTATION);
  assert.strictEqual(e.verificationStatus, VERIFICATION.SOURCE_INSPECTED);
  assert.ok(Array.isArray(e.limitations));
});

test('createEvidence requires claim and source', (t) => {
  assert.throws(() => createEvidence({ source: 'x' }));
  assert.throws(() => createEvidence({ claim: 'x' }));
});

test('stableId is deterministic per source+location', (t) => {
  const a = stableId('README.md', null);
  const b = stableId('README.md', null);
  assert.strictEqual(a, b);
  const c = stableId('README.md', 'line 1');
  assert.notStrictEqual(a, c);
});

test('evidenceSummary aggregates counts', (t) => {
  const evidence = [
    createEvidence({ claim: 'a', source: 's1', category: CATEGORY.SOURCE_CODE, verificationStatus: VERIFICATION.SOURCE_INSPECTED }),
    createEvidence({ claim: 'b', source: 's2', category: CATEGORY.TEST, verificationStatus: VERIFICATION.TEST_BACKED }),
  ];
  const summary = evidenceSummary(evidence);
  assert.strictEqual(summary.total, 2);
  assert.strictEqual(summary.byCategory['source-code'], 1);
  assert.strictEqual(summary.byStatus['test-backed'], 1);
});
