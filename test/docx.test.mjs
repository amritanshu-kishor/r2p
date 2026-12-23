import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { mkdtempSync, readFileSync, rmSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { buildPitchModel } from '../src/pitch-model.mjs';
import { renderDocx } from '../src/docx.mjs';

// DOCX is a ZIP; extract word/document.xml. Write to system temp, then read
// via unzip using an msys2 path (forward slashes, drive letter lowercased).
function documentXml(docxPath) {
  const verify = join(tmpdir(), 'r2p-verify.docx');
  copyFileSync(docxPath, verify);
  const msys = verify.replace(/\\/g, '/').replace(/^([A-Z]):\//, (m, d) => `/${d.toLowerCase()}/`);
  return execFileSync('unzip', ['-p', msys, 'word/document.xml'], { encoding: 'utf8' });
}

function makeModel() {
  return buildPitchModel({
    discovery: { root: '/root', fileCount: 10, dirCount: 3, monorepo: false,
      languages: ['JavaScript'], frameworks: ['Express'], entryPoints: ['index.js'] },
    evidence: [{ id: 'ev_1', claim: 'Express entry point present', source: 'index.js',
      location: 'index.js:1', category: 'source-code', verificationStatus: 'source-inspected',
      limitations: [], relevance: 'architecture' }],
    classifiers: [{ name: 'Entry point', classification: 'Implemented', note: null }],
    idea: { productName: 'Demo App', problem: 'does X', capabilities: [], limitations: [] },
    audience: 'investors',
    profile: { audience: 'investors', priority: ['problem'], terminology: 't', depth: 'executive', closing: 'c' },
    narrative: { modules: [{ key: 'problem', title: 'Problem', body: 'The problem is real.', kind: 'inference', evidence: ['ev_1'] }] },
    pagePlan: { pageCount: 2, orientation: 'portrait',
      pages: [
        { page: 1, orientation: 'portrait', purpose: 'identity', headline: 'Demo App', modules: ['problem'], priority: 'problem', pageBreak: true },
        { page: 2, orientation: 'portrait', purpose: 'problem', headline: 'The problem', modules: [], priority: null, pageBreak: true },
      ] },
    uncertainties: [], limitations: ['static'],
    review: { state: 'approved', approvedBy: 'user', approvedAt: '2026-01-01', revisions: [] },
  });
}

test('docx.renderDocx writes a valid, editable DOCX', async (t) => {
  const dir = mkdtempSync(tmpdir() + '/r2p-docx-');
  const out = join(dir, 'pitch.docx');
  try {
    const model = makeModel();
    await renderDocx(model, out);
    const buf = readFileSync(out);
    assert.ok(buf.length > 1000, 'DOCX should have content');
    const xml = documentXml(out);
    // Editable text content present in document.xml
    assert.ok(xml.includes('Demo App'), 'document contains project name');
    assert.ok(xml.includes('The problem is real'), 'document contains module body');
    // Native heading structure present (Word navigation/TOC)
    assert.ok(xml.includes('w:val="Heading1"'), 'document uses native Heading 1');
    assert.ok(xml.includes('w:val="Heading2"'), 'document uses native Heading 2');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('docx.renderDocx supports landscape orientation', async (t) => {
  const dir = mkdtempSync(tmpdir() + '/r2p-docx-land-');
  const out = join(dir, 'pitch.docx');
  try {
    const model = makeModel();
    model.orientation = 'landscape';
    await renderDocx(model, out);
    const buf = readFileSync(out);
    assert.ok(buf.length > 1000);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
