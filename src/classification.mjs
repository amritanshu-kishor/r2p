export const CLASSIFICATION = {
  VERIFIED: 'Verified',
  IMPLEMENTED: 'Implemented',
  PARTIAL: 'Partial',
  MOCKED: 'Mocked',
  PLANNED: 'Planned',
  UNKNOWN: 'Unknown',
};

export const ALL_CLASSIFICATIONS = [
  CLASSIFICATION.VERIFIED,
  CLASSIFICATION.IMPLEMENTED,
  CLASSIFICATION.PARTIAL,
  CLASSIFICATION.MOCKED,
  CLASSIFICATION.PLANNED,
  CLASSIFICATION.UNKNOWN,
];

// Classify a single feature based on the evidence available for it.
// - Verified: source-inspected AND test-backed evidence exists.
// - Implemented: implementation exists in source but behaviour is not verified by tests.
// - Partial: implementation present but incomplete (evidence states it).
// - Mocked: source shows stubs/placeholders.
// - Planned: mentioned only as future work (docs/roadmap), no implementation.
// - Unknown: insufficient evidence.
export function classifyFeature({ name, evidence, note }) {
  const evidenceList = Array.isArray(evidence) ? evidence : [];
  const hasTestBacked = evidenceList.some((e) => e.verificationStatus === 'test-backed');
  const hasSource = evidenceList.some((e) => e.category === 'source-code');
  const hasDocs = evidenceList.some((e) => e.category === 'documentation');

  // Explicit signals carried on evidence items.
  for (const e of evidenceList) {
    const claim = (e.claim || '').toLowerCase();
    if (claim.includes('mock') || claim.includes('stub') || claim.includes('placeholder')) {
      return { name, classification: CLASSIFICATION.MOCKED, evidence, note };
    }
    if (claim.includes('planned') || claim.includes('future') || claim.includes('roadmap')) {
      return { name, classification: CLASSIFICATION.PLANNED, evidence, note };
    }
    if (claim.includes('partial') || claim.includes('incomplete')) {
      return { name, classification: CLASSIFICATION.PARTIAL, evidence, note };
    }
  }

  if (hasTestBacked && hasSource) {
    return { name, classification: CLASSIFICATION.VERIFIED, evidence, note };
  }
  if (hasSource) {
    return { name, classification: CLASSIFICATION.IMPLEMENTED, evidence, note };
  }
  if (hasDocs) {
    return { name, classification: CLASSIFICATION.PLANNED, evidence, note };
  }
  return { name, classification: CLASSIFICATION.UNKNOWN, evidence, note };
}

export function classifyFeatures(features) {
  return features.map((f) => classifyFeature(f));
}

export function auditSummary(features) {
  const counts = {};
  for (const f of features) {
    counts[f.classification] = (counts[f.classification] || 0) + 1;
  }
  return { total: features.length, counts };
}
