import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { classifyFeature, classifyFeatures, auditSummary, CLASSIFICATION } from '../src/classification.mjs';
import { createEvidence, CATEGORY, VERIFICATION } from '../src/evidence.mjs';

test('classifyFeature: source + test-backed = Verified', (t) => {
  const evidence = [
    createEvidence({ claim: 'implemented', source: 'src/a.js', category: CATEGORY.SOURCE_CODE, verificationStatus: VERIFICATION.SOURCE_INSPECTED }),
    createEvidence({ claim: 'tested', source: 'tests/a.test.js', category: CATEGORY.TEST, verificationStatus: VERIFICATION.TEST_BACKED }),
  ];
  const r = classifyFeature({ name: 'Feature A', evidence });
  assert.strictEqual(r.classification, CLASSIFICATION.VERIFIED);
});

test('classifyFeature: source only = Implemented', (t) => {
  const evidence = [
    createEvidence({ claim: 'implemented', source: 'src/a.js', category: CATEGORY.SOURCE_CODE, verificationStatus: VERIFICATION.SOURCE_INSPECTED }),
  ];
  const r = classifyFeature({ name: 'Feature B', evidence });
  assert.strictEqual(r.classification, CLASSIFICATION.IMPLEMENTED);
});

test('classifyFeature: docs only = Planned', (t) => {
  const evidence = [
    createEvidence({ claim: 'planned feature', source: 'docs/roadmap.md', category: CATEGORY.DOCUMENTATION, verificationStatus: VERIFICATION.SOURCE_INSPECTED }),
  ];
  const r = classifyFeature({ name: 'Feature C', evidence });
  assert.strictEqual(r.classification, CLASSIFICATION.PLANNED);
});

test('classifyFeature: mock signal = Mocked', (t) => {
  const evidence = [
    createEvidence({ claim: 'this is a mock stub', source: 'src/auth.js', category: CATEGORY.SOURCE_CODE, verificationStatus: VERIFICATION.SOURCE_INSPECTED }),
  ];
  const r = classifyFeature({ name: 'Auth', evidence });
  assert.strictEqual(r.classification, CLASSIFICATION.MOCKED);
});

test('classifyFeature: insufficient evidence = Unknown', (t) => {
  const r = classifyFeature({ name: 'Ghost', evidence: [] });
  assert.strictEqual(r.classification, CLASSIFICATION.UNKNOWN);
});

test('classifyFeatures maps over many features', (t) => {
  const features = [
    { name: 'A', evidence: [] },
    { name: 'B', evidence: [] },
  ];
  const result = classifyFeatures(features);
  assert.strictEqual(result.length, 2);
  assert.strictEqual(result[0].classification, CLASSIFICATION.UNKNOWN);
});

test('auditSummary counts classifications', (t) => {
  const features = [
    { name: 'A', classification: CLASSIFICATION.VERIFIED },
    { name: 'B', classification: CLASSIFICATION.VERIFIED },
    { name: 'C', classification: CLASSIFICATION.IMPLEMENTED },
  ];
  const summary = auditSummary(features);
  assert.strictEqual(summary.total, 3);
  assert.strictEqual(summary.counts.Verified, 2);
  assert.strictEqual(summary.counts.Implemented, 1);
});
