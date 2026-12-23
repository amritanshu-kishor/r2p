import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createReview, reviseReview, approveReview, rejectReview, isApproved, reviewPayload, REVIEW_STATES } from '../src/review.mjs';

test('createReview starts as proposed', (t) => {
  const r = createReview();
  assert.strictEqual(r.state, 'proposed');
  assert.strictEqual(r.approvedAt, null);
  assert.ok(Array.isArray(r.revisions));
});

test('reviseReview moves to revised and records revision', (t) => {
  const r = createReview();
  const r2 = reviseReview(r, { section: 'audience', change: 'switched to investors', by: 'user' });
  assert.strictEqual(r2.state, 'revised');
  assert.strictEqual(r2.revisions.length, 1);
  assert.strictEqual(r2.revisions[0].section, 'audience');
  assert.strictEqual(r2.approvedAt, null);
  // original unchanged
  assert.strictEqual(r.state, 'proposed');
});

test('approveReview sets approved state', (t) => {
  const r = createReview();
  const r2 = approveReview(r, { by: 'user' });
  assert.strictEqual(r2.state, 'approved');
  assert.ok(r2.approvedAt);
  assert.strictEqual(r2.approvedBy, 'user');
  assert.strictEqual(isApproved(r2), true);
  assert.strictEqual(isApproved(r), false);
});

test('rejectReview sets rejected state', (t) => {
  const r = createReview();
  const r2 = rejectReview(r, { reason: 'needs work' });
  assert.strictEqual(r2.state, 'rejected');
  assert.strictEqual(isApproved(r2), false);
});

test('REVIEW_STATES lists the four states', (t) => {
  assert.deepStrictEqual(REVIEW_STATES, ['proposed', 'revised', 'approved', 'rejected']);
});

test('reviewPayload assembles the review sections', (t) => {
  const p = reviewPayload({ findings: {}, stack: {}, architecture: {}, idea: {}, problemSolution: {}, audit: {}, evidence: [], positioning: {}, audiences: [], storyline: [], pagePlan: {}, design: {}, uncertainties: [] });
  assert.strictEqual(p.state, 'proposed');
  assert.ok(p.sections.findings);
  assert.ok(p.sections.technologyStack);
  assert.ok(p.sections.productInterpretation);
  assert.ok(p.sections.problemAndSolution);
  assert.ok(p.sections.featureAudit);
  assert.ok(p.sections.evidenceReferences);
  assert.ok(p.sections.positioning);
  assert.ok(p.sections.audienceRecommendations);
  assert.ok(p.sections.storyline);
  assert.ok(p.sections.pagePlan);
  assert.ok(p.sections.designDirection);
  assert.ok(p.sections.uncertainties);
  assert.ok(p.createdAt);
});
