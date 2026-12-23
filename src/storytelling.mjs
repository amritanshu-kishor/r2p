import { audienceProfile } from './audience.mjs';

// Narrative modules per section 11. Each module has: title, body (assembled from
// evidence + inference), evidence (ids), kind (fact/inference), audienceBias.
// The host AI agent supplies reasoning; R2P assembles structure and cites evidence.
// No metrics are fabricated; anything numeric comes from actual discovery data.
export const MODULES = [
  'product-identity',
  'problem',
  'opportunity',
  'solution',
  'product-experience',
  'architecture',
  'differentiation',
  'validation',
  'vision',
];

export function assembleNarrative({ idea, classifiers, evidence, audience, discovery }) {
  const profile = audienceProfile(audience);
  const modules = [];

  modules.push(buildModule({
    key: 'product-identity',
    title: 'Product identity',
    body: describe(idea.productName, 'product name'),
    evidence: evidenceIds(evidence, 'product-identity'),
    kind: idea.productName && idea.productName.kind ? idea.productName.kind : 'inference',
  }));

  modules.push(buildModule({
    key: 'problem',
    title: 'Problem',
    body: describe(idea.problem, 'problem statement'),
    evidence: evidenceIds(evidence, 'problem'),
    kind: idea.problem && idea.problem.kind ? idea.problem.kind : 'inference',
  }));

  modules.push(buildModule({
    key: 'opportunity',
    title: 'Opportunity',
    body: opportunityBody(discovery, idea),
    evidence: evidenceIds(evidence, 'opportunity'),
    kind: 'inference',
  }));

  modules.push(buildModule({
    key: 'solution',
    title: 'Solution',
    body: describe(idea.solution, 'solution description'),
    evidence: evidenceIds(evidence, 'solution'),
    kind: idea.solution && idea.solution.kind ? idea.solution.kind : 'inference',
  }));

  modules.push(buildModule({
    key: 'product-experience',
    title: 'Product experience',
    body: experienceBody(discovery, idea, classifiers),
    evidence: evidenceIds(evidence, 'product-experience'),
    kind: 'mixed',
  }));

  modules.push(buildModule({
    key: 'architecture',
    title: 'Architecture',
    body: describe(idea.architecture, 'architecture description'),
    evidence: evidenceIds(evidence, 'architecture'),
    kind: idea.architecture && idea.architecture.kind ? idea.architecture.kind : 'inference',
  }));

  modules.push(buildModule({
    key: 'differentiation',
    title: 'Differentiation',
    body: differentiationBody(idea, classifiers),
    evidence: evidenceIds(evidence, 'differentiation'),
    kind: 'inference',
  }));

  modules.push(buildModule({
    key: 'validation',
    title: 'Validation',
    body: validationBody(classifiers, evidence),
    evidence: evidenceIds(evidence, 'validation'),
    kind: 'fact',
  }));

  modules.push(buildModule({
    key: 'vision',
    title: 'Vision',
    body: describe(idea.futureDirection, 'future direction'),
    evidence: evidenceIds(evidence, 'vision'),
    kind: idea.futureDirection && idea.futureDirection.kind ? idea.futureDirection.kind : 'inference',
  }));

  // Order modules by audience priority, then canonical order.
  modules.sort((a, b) => {
    const pa = profile.priority.indexOf(a.key);
    const pb = profile.priority.indexOf(b.key);
    const na = pa === -1 ? 99 : pa;
    const nb = pb === -1 ? 99 : pb;
    return na - nb;
  });

  return { modules, profile };
}

function buildModule({ key, title, body, evidence, kind }) {
  return { key, title, body, evidence: Array.isArray(evidence) ? evidence : [], kind };
}

function describe(field, label) {
  if (!field) return `No ${label} established from repository evidence.`;
  if (typeof field === 'string') return field;
  if (field.status === 'unresolved') return `No ${label} established from repository evidence (host-agent input required).`;
  return field.text || field.body || String(field);
}

function opportunityBody(discovery, idea) {
  const parts = [];
  if (discovery.languages && discovery.languages.length) {
    parts.push(`Built with ${discovery.languages.join(', ')}.`);
  }
  if (discovery.frameworks && discovery.frameworks.length) {
    parts.push(`Uses ${discovery.frameworks.join(', ')}.`);
  }
  if (discovery.entryPoints && discovery.entryPoints.length) {
    parts.push(`Entry point(s): ${discovery.entryPoints.join(', ')}.`);
  }
  if (!parts.length) parts.push('No structural signals available to size the opportunity.');
  return parts.join(' ');
}

function experienceBody(discovery, idea, classifiers) {
  const parts = [];
  if (idea.capabilities && idea.capabilities.length) {
    parts.push(`Capabilities: ${idea.capabilities.join('; ')}.`);
  }
  const implemented = classifiers.filter((c) => c.classification === 'Implemented').length;
  const verified = classifiers.filter((c) => c.classification === 'Verified').length;
  parts.push(`${implemented} feature(s) implemented, ${verified} verified by tests.`);
  return parts.join(' ') || 'No product-experience evidence available.';
}

function differentiationBody(idea, classifiers) {
  const parts = [];
  const verified = classifiers.filter((c) => c.classification === 'Verified').length;
  if (verified) parts.push(`${verified} capability(ies) verified by tests — a demonstrable edge.`);
  if (idea.capabilities && idea.capabilities.length) {
    parts.push(`Distinguishing capabilities: ${idea.capabilities.join('; ')}.`);
  }
  return parts.length ? parts.join(' ') : 'No differentiation evidence available.';
}

function validationBody(classifiers, evidence) {
  const verified = classifiers.filter((c) => c.classification === 'Verified');
  const implemented = classifiers.filter((c) => c.classification === 'Implemented');
  const parts = [];
  parts.push(`${verified.length} feature(s) verified through source + test evidence.`);
  parts.push(`${implemented.length} feature(s) implemented but not yet test-verified.`);
  const testEvidence = evidence.filter((e) => e.category === 'test');
  if (testEvidence.length) parts.push(`${testEvidence.length} test-backed evidence item(s).`);
  return parts.join(' ');
}

function evidenceIds(evidence, key) {
  return evidence
    .filter((e) => (e.relevance && e.relevance.includes(key)) || e.category === 'test')
    .map((e) => e.id);
}
