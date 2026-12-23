import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildPitchModel } from '../src/pitch-model.mjs';
import { renderPdf } from '../src/pdf.mjs';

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

test('pdf.renderPdf writes a valid PDF', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'r2p-pdf-'));
  const out = join(dir, 'pitch.pdf');
  try {
    const model = makeModel();
    await renderPdf(model, out);
    const buf = readFileSync(out);
    assert.ok(buf.length > 1000, 'PDF should have content');
    assert.ok(buf.slice(0, 5).toString() === '%PDF-', 'should start with PDF header');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('pdf.renderPdf supports landscape orientation', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'r2p-pdf-land-'));
  const out = join(dir, 'pitch.pdf');
  try {
    const model = makeModel();
    model.orientation = 'landscape';
    await renderPdf(model, out);
    const buf = readFileSync(out);
    assert.ok(buf.length > 1000);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
