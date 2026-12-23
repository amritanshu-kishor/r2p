import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { discover } from '../src/discovery.mjs';
import { createWorkspace } from '../src/security.mjs';

test('discovery counts files and detects languages', (t) => {
  const result = discover('test/fixtures/frontend-only');
  assert.ok(result.fileCount > 0);
  assert.ok(result.languages.includes('JavaScript'));
  assert.ok(result.frameworks.includes('Vite'));
  assert.strictEqual(result.readme, 'README.md');
  assert.strictEqual(result.monorepo, false);
});

test('discovery detects backend-only stack', (t) => {
  const result = discover('test/fixtures/backend-only');
  assert.ok(result.languages.includes('JavaScript'));
  assert.ok(result.frameworks.includes('Express'));
  assert.ok(result.categories.tests.length > 0);
});

test('discovery detects full-stack', (t) => {
  const result = discover('test/fixtures/full-stack');
  assert.ok(result.frameworks.includes('Express'));
});

test('discovery detects monorepo', (t) => {
  const result = discover('test/fixtures/monorepository');
  assert.strictEqual(result.monorepo, true);
  assert.ok(result.projectRoots.length > 1);
});

test('discovery flags missing README', (t) => {
  const result = discover('test/fixtures/missing-readme');
  assert.strictEqual(result.readme, null);
});

test('discovery excludes dependency and build directories', (t) => {
  const result = discover('test/fixtures/frontend-only');
  assert.ok(!result.files.some((f) => f.includes('node_modules')));
  assert.ok(!result.files.some((f) => f.includes('/dist/')));
});

test('discovery handles large repository within limits', (t) => {
  const result = discover('test/fixtures/large-repository');
  assert.ok(result.fileCount > 100);
  // oversized file is simply not read by readFile; discovery still lists it
  assert.ok(result.files.some((f) => f.endsWith('big.txt')));
});

test('discovery detects multiple languages in multiple-project-roots', (t) => {
  const result = discover('test/fixtures/multiple-project-roots');
  assert.ok(result.languages.includes('JavaScript'));
  assert.ok(result.languages.includes('Rust'));
});

test('discovery throws WorkspaceError for non-existent root', (t) => {
  assert.throws(() => discover('test/fixtures/does-not-exist'));
});
