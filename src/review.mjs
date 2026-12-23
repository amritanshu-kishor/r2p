// Review-state handling (section 15). A review flows: proposed -> revised -> approved.
// Approved content is preserved unless a change affects it.
export const REVIEW_STATES = ['proposed', 'revised', 'approved', 'rejected'];

export function createReview({ state = 'proposed', revisions = [] } = {}) {
  if (!REVIEW_STATES.includes(state)) {
    throw new Error(`Invalid review state: ${state}`);
  }
  return {
    state,
    approvedAt: null,
    approvedBy: null,
    revisions: Array.isArray(revisions) ? revisions : [],
  };
}

export function reviseReview(review, { section, change, reason, by }) {
  const revision = {
    id: `rev_${Date.now()}`,
    at: new Date().toISOString(),
    section,
    change,
    reason: reason || null,
    by: by || null,
  };
  return {
    ...review,
    state: 'revised',
    revisions: [...review.revisions, revision],
    approvedAt: null,
    approvedBy: null,
  };
}

export function approveReview(review, { by, at } = {}) {
  return {
    ...review,
    state: 'approved',
    approvedAt: at || new Date().toISOString(),
    approvedBy: by || null,
  };
}

export function rejectReview(review, { reason, by } = {}) {
  return { ...review, state: 'rejected', approvedAt: null, approvedBy: null };
}

export function isApproved(review) {
  return review && review.state === 'approved';
}

export function reviewPayload({ findings, stack, architecture, idea, problemSolution,
                                audit, evidence, positioning, audiences, storyline,
                                pagePlan, design, uncertainties }) {
  return {
    state: 'proposed',
    sections: {
      findings,
      technologyStack: stack,
      architecture,
      productInterpretation: idea,
      problemAndSolution: problemSolution,
      featureAudit: audit,
      evidenceReferences: evidence,
      positioning,
      audienceRecommendations: audiences,
      storyline,
      pagePlan,
      designDirection: design,
      uncertainties,
    },
    createdAt: new Date().toISOString(),
  };
}
