import { createHash } from 'node:crypto';

// Verification statuses: only "source-inspected" is attainable by static analysis.
// Runtime verification requires executing the system and is explicitly NOT performed.
export const VERIFICATION = {
  SOURCE_INSPECTED: 'source-inspected',
  TEST_BACKED: 'test-backed',
  NOT_VERIFIED: 'not-verified',
  USER_PROVIDED: 'user-provided',
};

// Evidence categories per section 8.
export const CATEGORY = {
  REPOSITORY: 'repository',
  SOURCE_CODE: 'source-code',
  CONFIGURATION: 'configuration',
  TEST: 'test',
  RUNTIME: 'runtime',
  DOCUMENTATION: 'documentation',
  USER_PROVIDED: 'user-provided',
};

let counter = 0;
export function nextId() { return `ev_${++counter}`; }

// Create a deterministic evidence id from its source so identical evidence collapses.
export function stableId(source, location) {
  return `ev_${createHash('sha1').update(`${source}|${location || ''}`).digest('hex').slice(0, 12)}`;
}

export function createEvidence({
  id = nextId,
  claim,
  source,
  location,
  category = CATEGORY.SOURCE_CODE,
  verificationStatus = VERIFICATION.SOURCE_INSPECTED,
  limitations = [],
  relevance = '',
}) {
  if (!claim) throw new Error('evidence requires a claim');
  if (!source) throw new Error('evidence requires a source');
  return {
    id: typeof id === 'function' ? id(source, location) : id,
    claim: String(claim),
    source: String(source),
    location: location || null,
    category,
    verificationStatus,
    limitations: Array.isArray(limitations) ? limitations : [String(limitations)],
    relevance: relevance || null,
  };
}

export function evidenceSummary(evidence) {
  const byCategory = {};
  const byStatus = {};
  for (const e of evidence) {
    byCategory[e.category] = (byCategory[e.category] || 0) + 1;
    byStatus[e.verificationStatus] = (byStatus[e.verificationStatus] || 0) + 1;
  }
  return { total: evidence.length, byCategory, byStatus };
}
