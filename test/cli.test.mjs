import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const BIN = 'node bin/r2p.js';

function run(args, cwd = 'D:\\r2p') {
  try {
    const out = execFileSync('node', ['bin/r2p.js', ...args], { cwd, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    return { ok: true, stdout: out, stderr: '', code: 0 };
  } catch (err) {
    return { ok: false, stdout: err.stdout || '', stderr: err.stderr || '', code: err.status || 1 };
  }
}

test('cli discover returns structured findings', (t) => {
  const r = run(['discover', 'test/fixtures/frontend-only']);
  assert.strictEqual(r.ok, true, r.stderr);
  const d = JSON.parse(r.stdout);
  assert.strictEqual(d.ok, true);
  assert.ok(d.discovery.fileCount > 0);
  assert.ok(d.discovery.languages.length > 0);
});

test('cli review recommend sets page count', (t) => {
  const r = run(['review', 'test/fixtures/full-stack', '--pages', 'recommend']);
  assert.strictEqual(r.ok, true, r.stderr);
  const d = JSON.parse(r.stdout);
  assert.strictEqual(d.selectionMethod, 'recommended-confirmed');
  assert.ok(d.pageCount >= 1 && d.pageCount <= 9);
  assert.ok(d.review);
});

test('cli review user-chosen page count', (t) => {
  const r = run(['review', 'test/fixtures/full-stack', '--pages', '3', '--audience', 'investors']);
  assert.strictEqual(r.ok, true, r.stderr);
  const d = JSON.parse(r.stdout);
  assert.strictEqual(d.pageCount, 3);
  assert.strictEqual(d.selectionMethod, 'user-chosen');
  assert.strictEqual(d.audience, 'investors');
});

test('cli review rejects invalid page count', (t) => {
  const r = run(['review', 'test/fixtures/full-stack', '--pages', '12']);
  assert.strictEqual(r.ok, false);
});

test('cli blueprint requires approval', (t) => {
  const r = run(['blueprint', 'test/fixtures/full-stack', '--pages', '3', '--audience', 'clients']);
  assert.strictEqual(r.ok, false);
  assert.ok(/requires user approval/.test(r.stderr));
});

test('cli blueprint generates and validates', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'r2p-cli-'));
  const out = join(dir, 'bp.json');
  try {
    const r = run(['blueprint', 'test/fixtures/full-stack', '--pages', '3', '--audience', 'clients', '--approve', '--out', out]);
    assert.strictEqual(r.ok, true, r.stderr);
    const d = JSON.parse(r.stdout);
    assert.strictEqual(d.ok, true);
    assert.ok(d.blueprint.review.state === 'approved');
    // validate the written file
    const v = run(['validate', out]);
    assert.strictEqual(v.ok, true, v.stderr);
    const vd = JSON.parse(v.stdout);
    assert.strictEqual(vd.ok, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('cli validate rejects invalid blueprint', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'r2p-cli-'));
  const bad = join(dir, 'bad.json');
  try {
    writeFileSync(bad, JSON.stringify({ not: 'a blueprint' }));
    const v = run(['validate', bad]);
    assert.strictEqual(v.ok, false);
    const vd = JSON.parse(v.stdout);
    assert.strictEqual(vd.ok, false);
    assert.ok(vd.errors.length > 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('cli validate accepts valid blueprint', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'r2p-cli-'));
  const good = join(dir, 'good.json');
  try {
    writeFileSync(good, JSON.stringify({
      schemaVersion: '1.0.0',
      projectIdentity: { name: 'App', kind: 'application', source: '/root' },
      workspace: { root: '/root', fileCount: 1, monorepo: false, languages: ['JavaScript'] },
      technologyStack: {},
      productInterpretation: {},
      centralMessage: {},
      problemAndSolution: {},
      audienceAndPositioning: { audience: 'general' },
      evidence: [],
      featureClassifications: [],
      narrativeModules: [],
      pagePlan: { pageCount: 2, orientation: 'landscape', pages: [] },
      designDirection: {},
      review: { state: 'proposed' },
    }));
    const v = run(['validate', good]);
    assert.strictEqual(v.ok, true, v.stderr);
    assert.strictEqual(JSON.parse(v.stdout).ok, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
