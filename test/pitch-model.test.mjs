import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { buildPitchModel, validatePitchModel, pitchModelSummary, PITCH_SCHEMA_VERSION } from '../src/pitch-model.mjs';
import { DESIGN_TOKENS, buildDesignDirection, pageOrientation } from '../src/design.mjs';

test('design tokens expose page, colors, typography, spacing, chart', (t) => {
  assert.ok(DESIGN_TOKENS.page);
  assert.ok(DESIGN_TOKENS.colors);
  assert.ok(DESIGN_TOKENS.typography);
  assert.ok(DESIGN_TOKENS.spacing);
  assert.ok(DESIGN_TOKENS.chart);
  assert.strictEqual(DESIGN_TOKENS.page.width, 210);
  assert.strictEqual(DESIGN_TOKENS.page.height, 297);
});

test('pageOrientation portrait for small counts, landscape otherwise', (t) => {
  assert.strictEqual(pageOrientation(1), 'portrait');
  assert.strictEqual(pageOrientation(2), 'portrait');
  assert.strictEqual(pageOrientation(3), 'landscape');
  assert.strictEqual(pageOrientation(9), 'landscape');
});

test('buildDesignDirection returns required keys', (t) => {
  const d = buildDesignDirection(6, 'investors', { capabilities: [] });
  assert.ok(typeof d.philosophy === 'string');
  assert.ok(typeof d.paletteSource === 'string');
  assert.ok(typeof d.orientation === 'string');
  assert.ok(Array.isArray(d.visualRequirements));
});

test('buildPitchModel produces a valid model', (t) => {
  const model = buildPitchModel({
    discovery: { root: '/root', fileCount: 10, dirCount: 3, monorepo: false, languages: ['JavaScript'], frameworks: ['Express'], entryPoints: ['index.js'] },
    evidence: [{ id: 'ev_1', claim: 'x', source: 'index.js', location: 'index.js:1', category: 'source-code', verificationStatus: 'source-inspected', limitations: [], relevance: 'architecture' }],
    classifiers: [{ name: 'Entry point', classification: 'Implemented', note: null }],
    idea: { productName: 'App', problem: 'does X', capabilities: [], limitations: [] },
    audience: 'investors',
    profile: { audience: 'investors', priority: ['problem'], terminology: 't', depth: 'executive', closing: 'c' },
    narrative: { modules: [{ key: 'problem', title: 'Problem', body: 'b', kind: 'inference', evidence: ['ev_1'] }] },
    pagePlan: { pageCount: 3, orientation: 'landscape', pages: [{ page: 1, orientation: 'landscape', purpose: 'p', headline: 'h', modules: ['problem'], priority: 'problem', pageBreak: true }] },
    uncertainties: [],
    limitations: ['static'],
    review: { state: 'approved', approvedBy: 'user', approvedAt: '2026-01-01', revisions: [] },
  });
  assert.strictEqual(model.schemaVersion, PITCH_SCHEMA_VERSION);
  assert.strictEqual(model.project.name, 'App');
  assert.strictEqual(model.audience, 'investors');
  assert.strictEqual(model.narrative.length, 1);
  assert.strictEqual(model.pages.length, 1);
  assert.strictEqual(model.claims.length, 1);
  assert.strictEqual(model.review.state, 'approved');
});

test('validatePitchModel accepts valid model', (t) => {
  const model = buildPitchModel({
    discovery: { root: '/root', fileCount: 1, dirCount: 1, monorepo: false, languages: ['JavaScript'], frameworks: [], entryPoints: [] },
    evidence: [],
    classifiers: [],
    idea: { productName: 'App', capabilities: [], limitations: [] },
    audience: 'general',
    narrative: { modules: [] },
    pagePlan: { pageCount: 1, orientation: 'portrait', pages: [{ page: 1, orientation: 'portrait', purpose: 'p', headline: 'h', modules: [], priority: null, pageBreak: false }] },
    review: { state: 'proposed' },
  });
  const v = validatePitchModel(model);
  assert.strictEqual(v.valid, true, JSON.stringify(v.errors));
});

test('validatePitchModel rejects missing required field', (t) => {
  const v = validatePitchModel({ schemaVersion: PITCH_SCHEMA_VERSION });
  assert.strictEqual(v.valid, false);
  assert.ok(v.errors.length > 0);
});

test('pitchModelSummary returns stats', (t) => {
  const model = buildPitchModel({
    discovery: { root: '/root', fileCount: 1, dirCount: 1, monorepo: false, languages: [], frameworks: [], entryPoints: [] },
    evidence: [],
    classifiers: [{ name: 'a', classification: 'Verified' }, { name: 'b', classification: 'Implemented' }],
    idea: { productName: 'App', capabilities: [], limitations: [] },
    audience: 'general',
    narrative: { modules: [] },
    pagePlan: { pageCount: 2, orientation: 'portrait', pages: [] },
    review: { state: 'proposed' },
  });
  const s = pitchModelSummary(model);
  assert.strictEqual(s.classifications.verified, 1);
  assert.strictEqual(s.classifications.implemented, 1);
  assert.strictEqual(s.classifications.total, 2);
  assert.strictEqual(s.reviewState, 'proposed');
});
