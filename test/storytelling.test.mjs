import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { assembleNarrative, MODULES } from '../src/storytelling.mjs';

test('assembleNarrative returns all narrative modules with evidence', (t) => {
  const idea = {
    productName: { status: 'unresolved', kind: 'inference' },
    problem: { status: 'unresolved', kind: 'inference' },
    solution: { status: 'unresolved', kind: 'inference' },
    architecture: { status: 'unresolved', kind: 'inference' },
    futureDirection: { status: 'unresolved', kind: 'inference' },
    capabilities: [],
    limitations: [],
  };
  const discovery = { languages: ['JavaScript'], frameworks: ['Express'], entryPoints: ['src/server.js'] };
  const classifiers = [];
  const evidence = [];
  const out = assembleNarrative({ idea, classifiers, evidence, audience: 'investors', discovery });
  assert.strictEqual(out.modules.length, MODULES.length);
  const keys = out.modules.map((m) => m.key);
  for (const key of MODULES) assert.ok(keys.includes(key));
  for (const m of out.modules) {
    assert.ok(m.title);
    assert.ok(m.body);
    assert.ok(['fact', 'inference', 'mixed'].includes(m.kind));
    assert.ok(Array.isArray(m.evidence));
  }
});

test('narrative does not fabricate metrics', (t) => {
  const idea = { productName: { status: 'unresolved', kind: 'inference' }, problem: { status: 'unresolved', kind: 'inference' }, solution: { status: 'unresolved', kind: 'inference' }, architecture: { status: 'unresolved', kind: 'inference' }, futureDirection: { status: 'unresolved', kind: 'inference' }, capabilities: [], limitations: [] };
  const out = assembleNarrative({ idea, classifiers: [], evidence: [], audience: 'general', discovery: { languages: [], frameworks: [], entryPoints: [] } });
  const bodies = out.modules.map((m) => m.body).join(' ');
  // no invented percentages/currency/customer counts
  assert.ok(!/\d+%/.test(bodies));
  assert.ok(!/\$\d/.test(bodies));
});
