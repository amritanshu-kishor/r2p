import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { interpretProduct, centralIdea, unresolvedFields } from '../src/understanding.mjs';

test('interpretProduct records facts and inferences', (t) => {
  const discovery = { root: '/root', fileCount: 10, dirCount: 3, languages: ['JavaScript'], frameworks: ['Express'], readme: 'README.md', entryPoints: ['src/server.js'], monorepo: false };
  const out = interpretProduct({ discovery, evidence: [], classifiers: [] });
  assert.ok(out.facts.some((f) => f.claim.includes('10 files')));
  assert.ok(out.facts.some((f) => f.claim.includes('JavaScript')));
  assert.ok(out.facts.some((f) => f.claim.includes('Express')));
  assert.ok(out.facts.some((f) => f.claim.includes('README.md')));
  assert.ok(out.facts.some((f) => f.claim.includes('entry point')));
  assert.strictEqual(out.ambiguous, false);
});

test('interpretProduct flags ambiguous when no readme and no languages', (t) => {
  const discovery = { root: '/root', fileCount: 0, dirCount: 0, languages: [], frameworks: [], readme: null, entryPoints: [], monorepo: false };
  const out = interpretProduct({ discovery, evidence: [], classifiers: [] });
  assert.strictEqual(out.ambiguous, true);
});

test('centralIdea marks missing fields unresolved', (t) => {
  const idea = centralIdea({});
  assert.strictEqual(idea.productName.status, 'unresolved');
  assert.strictEqual(idea.productName.kind, 'inference');
  assert.strictEqual(unresolvedFields(idea).length, 7);
});

test('centralIdea accepts provided values', (t) => {
  const idea = centralIdea({ productName: 'App', problem: 'X', solution: 'Y' });
  assert.strictEqual(idea.productName, 'App');
  assert.strictEqual(unresolvedFields(idea).length, 4);
});
