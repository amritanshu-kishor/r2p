import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { validateBlueprint, BLUEPRINT_SCHEMA, SCHEMA_VERSION } from '../src/schema.mjs';

function validBlueprint() {
  return {
    schemaVersion: SCHEMA_VERSION,
    projectIdentity: { name: 'App', kind: 'application', source: '/root' },
    workspace: { root: '/root', fileCount: 5, monorepo: false, languages: ['JavaScript'] },
    technologyStack: { languages: ['JavaScript'], frameworks: [] },
    productInterpretation: {},
    centralMessage: {},
    problemAndSolution: {},
    audienceAndPositioning: { audience: 'investors' },
    evidence: [],
    featureClassifications: [],
    narrativeModules: [],
    pagePlan: { pageCount: 3, orientation: 'landscape', pages: [] },
    designDirection: {},
    review: { state: 'proposed' },
  };
}

test('validateBlueprint accepts a valid blueprint', (t) => {
  const v = validateBlueprint(validBlueprint());
  assert.strictEqual(v.valid, true);
  assert.strictEqual(v.errors.length, 0);
});

test('validateBlueprint rejects missing required field', (t) => {
  const b = validBlueprint();
  delete b.projectIdentity;
  const v = validateBlueprint(b);
  assert.strictEqual(v.valid, false);
  assert.ok(v.errors.some((e) => e.path === 'projectIdentity'));
});

test('validateBlueprint rejects wrong type', (t) => {
  const b = validBlueprint();
  b.pagePlan.pageCount = 'three';
  const v = validateBlueprint(b);
  assert.strictEqual(v.valid, false);
  assert.ok(v.errors.some((e) => e.path === 'pagePlan.pageCount'));
});

test('validateBlueprint rejects out-of-range pageCount', (t) => {
  const b = validBlueprint();
  b.pagePlan.pageCount = 10;
  const v = validateBlueprint(b);
  assert.strictEqual(v.valid, false);
});

test('validateBlueprint rejects unknown classification enum', (t) => {
  const b = validBlueprint();
  b.featureClassifications = [{ name: 'X', classification: 'Maybe' }];
  const v = validateBlueprint(b);
  assert.strictEqual(v.valid, false);
});

test('validateBlueprint rejects additional properties', (t) => {
  const b = validBlueprint();
  b.projectIdentity.bogus = true;
  const v = validateBlueprint(b);
  assert.strictEqual(v.valid, false);
  assert.ok(v.errors.some((e) => e.path === 'projectIdentity.bogus'));
});

test('validateBlueprint allows null optional text fields', (t) => {
  const b = validBlueprint();
  b.productInterpretation.whatItIs = null;
  b.workspace.readme = null;
  const v = validateBlueprint(b);
  assert.strictEqual(v.valid, true);
});

test('errors are path-annotated', (t) => {
  const b = validBlueprint();
  b.evidence = [{ id: '', claim: 'c', source: 's', category: 'repository', verificationStatus: 'source-inspected' }];
  const v = validateBlueprint(b);
  assert.ok(v.errors.some((e) => e.path.startsWith('evidence[0].id')));
});
