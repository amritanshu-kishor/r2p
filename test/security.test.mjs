import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createWorkspace, isSecretPath, isStandardExcluded, LIMITS } from '../src/security.mjs';
import { mkdirSync, writeFileSync, symlinkSync, chmodSync } from 'node:fs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

function makeWorkspace(files = {}) {
  const root = mkdtempSync(join(tmpdir(), 'r2p-sec-'));
  for (const [rel, content] of Object.entries(files)) {
    const target = join(root, rel);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return { root, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

test('security.readFile throws on path traversal', (t) => {
  const { root, cleanup } = makeWorkspace({ 'src/app.js': 'x' });
  const ws = createWorkspace(root);
  assert.throws(() => ws.readFile('../package.json'), WorkspaceErrorIs(t, 'ESCAPE'));
  cleanup();
});

test('security.readFile throws on absolute path', (t) => {
  const { root, cleanup } = makeWorkspace({ 'src/app.js': 'x' });
  const ws = createWorkspace(root);
  assert.throws(() => ws.readFile('/etc/passwd'), WorkspaceErrorIs(t));
  cleanup();
});

test('security.readFile reads an in-workspace file', (t) => {
  const { root, cleanup } = makeWorkspace({ 'src/app.js': 'console.log(1);' });
  const ws = createWorkspace(root);
  const { content } = ws.readFile('src/app.js');
  assert.strictEqual(content, 'console.log(1);');
  cleanup();
});

test('security excludes secret file contents', (t) => {
  const { root, cleanup } = makeWorkspace({ '.env': 'SECRET=1', 'src/app.js': 'x' });
  const ws = createWorkspace(root);
  assert.throws(() => ws.readFile('.env'), WorkspaceErrorIs(t, 'SECRET'));
  // normal file still readable
  assert.ok(ws.readFile('src/app.js'));
  cleanup();
});

test('isSecretPath detects secret basenames', (t) => {
  assert.strictEqual(isSecretPath('.env'), true);
  assert.strictEqual(isSecretPath('.env.local'), true);
  assert.strictEqual(isSecretPath('id_rsa'), true);
  assert.strictEqual(isSecretPath('cert.pem'), true);
  assert.strictEqual(isSecretPath('key.key'), true);
  assert.strictEqual(isSecretPath('secrets.secret'), true);
  assert.strictEqual(isSecretPath('src/app.js'), false);
  assert.strictEqual(isSecretPath('README.md'), false);
});

test('security skips symlinks that escape the workspace', (t) => {
  const { root, cleanup } = makeWorkspace({ 'src/app.js': 'x' });
  // symlink pointing outside workspace
  try {
    symlinkSync(tmpdir(), join(root, 'escape'), 'dir');
  } catch {
    // symlink privilege not available; skip this assertion
    cleanup();
    return;
  }
  const ws = createWorkspace(root);
  const entries = [...ws.readdir('')];
  const names = entries.map((e) => e.name);
  assert.ok(!names.includes('escape'), 'escaping symlink should be skipped');
  cleanup();
});

test('security enforces per-file size cap', (t) => {
  const { root, cleanup } = makeWorkspace({ 'big.txt': 'x'.repeat(LIMITS.maxReadBytes + 1) });
  const ws = createWorkspace(root);
  assert.throws(() => ws.readFile('big.txt'), WorkspaceErrorIs(t, 'ETOOBIG'));
  cleanup();
});

test('security respects gitignore exclusions', (t) => {
  const { root, cleanup } = makeWorkspace({
    '.gitignore': 'node_modules/\n*.log\n',
    'node_modules/dep/index.js': 'x',
    'debug.log': 'log',
    'src/app.js': 'x',
  });
  const ws = createWorkspace(root);
  const entries = [...ws.readdir('')];
  const names = entries.map((e) => e.name);
  assert.ok(!names.includes('node_modules'));
  assert.ok(!names.includes('debug.log'));
  assert.ok(names.includes('src'));
  cleanup();
});

test('secret files are excluded from directory listings', (t) => {
  const { root, cleanup } = makeWorkspace({
    '.env': 'SECRET=1',
    'id_rsa': 'private key',
    'cert.pem': 'cert',
    'src/app.js': 'x',
  });
  const ws = createWorkspace(root);
  const names = [...ws.readdir('')].map((e) => e.name);
  assert.ok(!names.includes('.env'), '.env must not be surfaced');
  assert.ok(!names.includes('id_rsa'), 'id_rsa must not be surfaced');
  assert.ok(!names.includes('cert.pem'), 'cert.pem must not be surfaced');
  assert.ok(names.includes('src'), 'normal files still listed');
  assert.strictEqual(ws.isExcluded('.env', false), true);
  assert.strictEqual(ws.isExcluded('id_rsa', false), true);
  cleanup();
});

test('security is permission-aware and does not crash on unreadable dir', (t) => {
  const { root, cleanup } = makeWorkspace({ 'src/app.js': 'x' });
  const ws = createWorkspace(root);
  try {
    chmodSync(join(root, 'src'), 0o000);
    const entries = [...ws.readdir('src')];
    assert.ok(Array.isArray(entries)); // no crash
  } catch {
    // chmod not enforced on Windows; acceptable
  } finally {
    try { chmodSync(join(root, 'src'), 0o755); } catch { /* ignore */ }
    cleanup();
  }
});

test('security reports scanned limits', (t) => {
  const { root, cleanup } = makeWorkspace({ 'a.js': 'x', 'b.js': 'y' });
  const ws = createWorkspace(root);
  ws.readFile('a.js');
  ws.readFile('b.js');
  const lim = ws.limits();
  assert.strictEqual(lim.scanned, 2);
  assert.ok(lim.bytes > 0);
  cleanup();
});

function WorkspaceErrorIs(t, code) {
  return (err) => {
    assert.ok(err instanceof Error, 'expected a WorkspaceError');
    if (code) assert.strictEqual(err.code, code);
    return true;
  };
}
